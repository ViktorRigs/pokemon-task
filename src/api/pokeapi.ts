import type { PokemonData } from '../battle/logic';

export interface PokemonResponse extends PokemonData {
  sprites: {
    front_default: string | null;
    back_default: string | null;
  };
}

const API_URL = 'https://pokeapi.co/api/v2/pokemon';
const REQUEST_TIMEOUT_MS = 10_000;

const cache = new Map<number, Promise<PokemonResponse>>();

async function requestPokemon(id: number): Promise<PokemonResponse> {
  const response = await fetch(`${API_URL}/${id}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`PokeAPI responded with ${response.status} for #${id}`);
  return response.json();
}

export function fetchPokemon(id: number): Promise<PokemonResponse> {
  let request = cache.get(id);
  if (!request) {
    request = requestPokemon(id);
    cache.set(id, request);
    request.catch(() => cache.delete(id));
  }
  return request;
}
