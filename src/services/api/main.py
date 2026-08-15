import asyncio
import os
from contextlib import asynccontextmanager

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))


POKEAPI_URL = os.getenv("POKEAPI_URL", "https://pokeapi.co/api/v2")
SPRITES_URL = os.getenv(
    "POKEAPI_SPRITES",
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork",
)
CORS_ORIGIN_REGEX = os.getenv("CORS_ORIGIN_REGEX", r"http://(localhost|127\.0\.0\.1):\d+")

POR_PAGINA = 20
MAX_RESULTADOS = 12


cliente: httpx.AsyncClient | None = None

# Cachés en memoria, compartidas por todos los usuarios. Se pierden al
# reiniciar el servidor, que para estos datos (no cambian nunca) sobra.
_pokemones: dict[str, dict] = {}
_indice: list[dict] | None = None
_evoluciones: dict[int, list] = {}
# Sin el lock, N peticiones simultáneas con la caché vacía descargarían el
# índice N veces.
_lock_indice = asyncio.Lock()


@asynccontextmanager
async def ciclo_de_vida(app: FastAPI):
    global cliente
    cliente = httpx.AsyncClient(timeout=15)
    yield
    await cliente.aclose()


app = FastAPI(
    title="API de Estudiantes y Pokémon",
    description="Login de estudiantes y pasarela a la PokeAPI",
    version="2.0.0",
    lifespan=ciclo_de_vida,
)

# Permite que el frontend (Vite) llame a esta API. Sin esto el navegador
# bloquea las peticiones por política CORS.
# Por defecto se acepta cualquier puerto de localhost porque Vite cambia de
# puerto solo cuando el 5173 está ocupado. En producción se fija el dominio
# real con la variable CORS_ORIGIN_REGEX.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=CORS_ORIGIN_REGEX,
    allow_methods=["*"],
    allow_headers=["*"],
)


ESTUDIANTES = [
    {
        "cedula": "30123456",
        "password": "ujap2024",
        "nombre": "María Rodríguez",
        "carrera": "Ingeniería Informática",
    },
    {
        "cedula": "28987654",
        "password": "pokedex123",
        "nombre": "Carlos Pérez",
        "carrera": "Ingeniería Industrial",
    },
    {
        "cedula": "31456789",
        "password": "clave456",
        "nombre": "Ana Gómez",
        "carrera": "Ingeniería Electrónica",
    },
]


class LoginRequest(BaseModel):
    cedula: str
    password: str


# --- Utilidades de la PokeAPI ---


async def pedir_json(url: str) -> dict:
    """GET a la PokeAPI traduciendo sus fallos a errores propios."""
    try:
        res = await cliente.get(url)
    except httpx.RequestError:
        raise HTTPException(status_code=502, detail="No se pudo contactar con la PokeAPI")

    if res.status_code == 404:
        raise HTTPException(status_code=404, detail="No encontrado en la PokeAPI")
    if res.is_error:
        raise HTTPException(
            status_code=502, detail=f"La PokeAPI respondió {res.status_code}"
        )

    return res.json()


def normalizar(data: dict) -> dict:
    """Del JSON enorme de la PokeAPI a lo justo que pinta una tarjeta."""
    stats = {s["stat"]["name"]: s["base_stat"] for s in data["stats"]}
    sprites = data["sprites"]
    oficial = sprites.get("other", {}).get("official-artwork", {}).get("front_default")

    return {
        "id": data["id"],
        "nombre": data["name"],
        "imagen": oficial or sprites.get("front_default"),
        "tipos": [t["type"]["name"] for t in data["types"]],
        "hp": stats.get("hp"),
        "fuerza": stats.get("attack"),
        "defensa": stats.get("defense"),
        "velocidad": stats.get("speed"),
    }


async def obtener_pokemon(query: str) -> dict:
    clave = str(query).strip().lower()

    if clave not in _pokemones:
        try:
            data = await pedir_json(f"{POKEAPI_URL}/pokemon/{clave}")
        except HTTPException as e:
            if e.status_code == 404:
                raise HTTPException(status_code=404, detail=f"{query} no encontrado")
            raise
        pokemon = normalizar(data)
        # Se guarda por nombre y por id para que ambas formas acierten.
        _pokemones[clave] = pokemon
        _pokemones[str(pokemon["id"])] = pokemon
        _pokemones[pokemon["nombre"]] = pokemon

    return _pokemones[clave]


def id_de_url(url: str) -> int:
    """Las urls de la PokeAPI terminan en el id: .../pokemon-species/4/"""
    return int(url.rstrip("/").split("/")[-1])


async def obtener_indice() -> list[dict]:
    """Lista completa de nombres. Una sola descarga por proceso."""
    global _indice

    async with _lock_indice:
        if _indice is None:
            data = await pedir_json(f"{POKEAPI_URL}/pokemon?limit=100000")
            _indice = [
                {"id": id_de_url(item["url"]), "nombre": item["name"]}
                for item in data["results"]
            ]

    return _indice


def coincidencias(texto: str, lista: list[dict], limite: int) -> list[dict]:
    """Un número busca por id; el texto por nombre, primero los que empiezan
    igual y luego los que lo contienen, que es el orden que uno espera."""
    if texto.isdigit():
        return [p for p in lista if str(p["id"]).startswith(texto)][:limite]

    empiezan = [p for p in lista if p["nombre"].startswith(texto)]
    contienen = [p for p in lista if not p["nombre"].startswith(texto) and texto in p["nombre"]]

    return (empiezan + contienen)[:limite]


async def en_paralelo(nombres: list[str]) -> list[dict]:
    """Pide varios Pokémon a la vez. En serie tardaría N veces más."""
    resultados = await asyncio.gather(
        *(obtener_pokemon(n) for n in nombres), return_exceptions=True
    )
    # Si uno falla se descarta en vez de tumbar la respuesta entera.
    return [p for p in resultados if isinstance(p, dict)]


def legible(recurso: dict) -> str:
    return recurso["name"].replace("-", " ")


def motivo(detalles: list) -> str:
    d = detalles[0] if detalles else None
    if not d:
        return ""

    if d.get("item"):
        return legible(d["item"])
    if (d.get("trigger") or {}).get("name") == "trade":
        return "Intercambio"
    if d.get("location"):
        return legible(d["location"])
    if d.get("min_happiness"):
        return "Felicidad"
    if d.get("min_affection"):
        return "Afecto"
    if d.get("known_move_type"):
        return f"Mov. {legible(d['known_move_type'])}"
    if d.get("min_level"):
        return f"Nv. {d['min_level']}"
    return legible(d["trigger"]) if d.get("trigger") else ""


def a_etapa(nodo: dict) -> dict:
    especie_id = id_de_url(nodo["species"]["url"])

    return {
        "id": especie_id,
        "nombre": nodo["species"]["name"],
        # El id de la especie coincide con el del Pokémon en su forma base,
        # así que la imagen sale directa y ahorra una petición por evolución.
        "imagen": f"{SPRITES_URL}/{especie_id}.png",
        "motivo": motivo(nodo.get("evolution_details") or []),
    }


# --- Endpoints ---


@app.get("/")
def bienvenida():
    return {
        "mensaje": "¡API funcionando! 🚀",
        "version": "2.0.0",
    }


@app.get("/salud")
def salud():
    return {"estado": "OK"}


@app.post("/login")
def login(datos: LoginRequest):
    estudiante = next(
        (
            e
            for e in ESTUDIANTES
            if e["cedula"] == datos.cedula.strip()
            and e["password"] == datos.password
        ),
        None,
    )

    if estudiante is None:
        raise HTTPException(status_code=401, detail="Cédula o contraseña incorrecta")

    return {
        "ok": True,
        "estudiante": {
            "cedula": estudiante["cedula"],
            "nombre": estudiante["nombre"],
            "carrera": estudiante["carrera"],
        },
    }


@app.get("/catalogo")
async def catalogo(pagina: int = Query(1, ge=1)):
    offset = (pagina - 1) * POR_PAGINA
    data = await pedir_json(
        f"{POKEAPI_URL}/pokemon?limit={POR_PAGINA}&offset={offset}"
    )

    total = data["count"]

    return {
        "pokemones": await en_paralelo([item["name"] for item in data["results"]]),
        "total": total,
        "totalPaginas": -(-total // POR_PAGINA),
        "porPagina": POR_PAGINA,
    }


@app.get("/buscar")
async def buscar(
    q: str = "",
    limite: int = Query(MAX_RESULTADOS, ge=1, le=50),
):
    """Búsqueda en vivo: filtra el índice en local y solo pide los datos de
    los que se van a pintar."""
    texto = q.strip().lower()
    if not texto:
        return []

    encontrados = coincidencias(texto, await obtener_indice(), limite)

    return await en_paralelo([p["nombre"] for p in encontrados])


@app.get("/pokemon/{query}")
async def pokemon(query: str):
    return await obtener_pokemon(query)


@app.get("/pokemon/{pokemon_id}/evoluciones")
async def evoluciones(pokemon_id: int):
    if pokemon_id in _evoluciones:
        return _evoluciones[pokemon_id]

    especie = await pedir_json(f"{POKEAPI_URL}/pokemon-species/{pokemon_id}")
    cadena = especie.get("evolution_chain")
    # Hay especies sin cadena registrada; no es un error, simplemente no
    # evolucionan.
    if not cadena:
        _evoluciones[pokemon_id] = []
        return []

    raiz = (await pedir_json(cadena["url"]))["chain"]

    etapas = []
    nivel = [raiz]

    while nivel:
        etapas.append([a_etapa(nodo) for nodo in nivel])
        nivel = [hijo for nodo in nivel for hijo in nodo["evolves_to"]]

    # Un solo nivel significa que no evoluciona ni proviene de nada.
    resultado = etapas if len(etapas) > 1 else []
    _evoluciones[pokemon_id] = resultado

    return resultado
