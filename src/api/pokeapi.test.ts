import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchPokemon } from './pokeapi';

const pikachu = {
  id: 25,
  name: 'pikachu',
  stats: [],
  types: [],
  sprites: { front_default: 'front.png', back_default: 'back.png' },
};

const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

const mockFetch = (...responses: (Response | Error)[]) => {
  const fetchMock = vi.fn();
  for (const response of responses) {
    if (response instanceof Error) fetchMock.mockRejectedValueOnce(response);
    else fetchMock.mockResolvedValueOnce(response);
  }
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchPokemon', () => {
  it('requests the pokemon by id', async () => {
    const fetchMock = mockFetch(jsonResponse(pikachu));
    await expect(fetchPokemon(25)).resolves.toEqual(pikachu);
    expect(fetchMock).toHaveBeenCalledWith('https://pokeapi.co/api/v2/pokemon/25', expect.anything());
  });

  it('reuses the cached request for the same id', async () => {
    const fetchMock = mockFetch(jsonResponse({ ...pikachu, id: 1 }));
    const first = fetchPokemon(1);
    const second = fetchPokemon(1);
    expect(second).toBe(first);
    await first;
    await fetchPokemon(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects on an error status and retries next time', async () => {
    const fetchMock = mockFetch(jsonResponse({}, 500), jsonResponse({ ...pikachu, id: 2 }));
    await expect(fetchPokemon(2)).rejects.toThrow(/500/);
    await expect(fetchPokemon(2)).resolves.toMatchObject({ id: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('rejects on a network error and retries next time', async () => {
    const fetchMock = mockFetch(new TypeError('Failed to fetch'), jsonResponse({ ...pikachu, id: 3 }));
    await expect(fetchPokemon(3)).rejects.toThrow('Failed to fetch');
    await expect(fetchPokemon(3)).resolves.toMatchObject({ id: 3 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
