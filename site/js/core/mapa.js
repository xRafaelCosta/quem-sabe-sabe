// Matemática dos mapas da rodada "Onde Fica?". Módulo puro (sem DOM).
import { MAPAS } from './conteudo.js';

const RAD = Math.PI / 180;
const cache = new Map();

/** Geometria do viewBox: projeção equirretangular com largura fixa de 1000. */
export function geometria(mapa) {
  if (cache.has(mapa)) return cache.get(mapa);
  const area = MAPAS[mapa];
  if (!area) throw new Error(`Mapa desconhecido: ${mapa}`);
  const cos = Math.cos(((area.norte + area.sul) / 2) * RAD);
  const k = 1000 / ((area.leste - area.oeste) * cos);
  const altura = Math.round((area.norte - area.sul) * k);
  const g = { ...area, cos, k, largura: 1000, altura };
  cache.set(mapa, g);
  return g;
}

export function projetar(mapa, lat, lon) {
  const g = geometria(mapa);
  return { x: (lon - g.oeste) * g.cos * g.k, y: (g.norte - lat) * g.k };
}

const arred3 = (n) => Math.round(n * 1000) / 1000;

export function desprojetar(mapa, x, y) {
  const g = geometria(mapa);
  const lon = g.oeste + x / (g.cos * g.k);
  const lat = g.norte - y / g.k;
  return {
    lat: arred3(Math.min(g.norte, Math.max(g.sul, lat))),
    lon: arred3(Math.min(g.leste, Math.max(g.oeste, lon))),
  };
}

export function distanciaKm(lat1, lon1, lat2, lon2) {
  const dLat = (lat2 - lat1) * RAD;
  const dLon = (lon2 - lon1) * RAD;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const ESCALA_LOCAL = { brasil: { perto: 30, escala: 350 }, mundo: { perto: 150, escala: 1500 } };

/** Pontos (0 a 1000) pela distância: cheio até `perto`, depois cai em exponencial. */
/** Onde Fica? (mapa): pela distância, em faixas redondas: 750, 500, 250, 100 ou 0. */
export function pontosLocal(km, mapa) {
  const { perto, escala } = ESCALA_LOCAL[mapa];
  const p = km <= perto ? 1 : Math.exp(-(km - perto) / escala);
  return p >= 0.9 ? 750 : p >= 0.6 ? 500 : p >= 0.3 ? 250 : p >= 0.1 ? 100 : 0;
}

export function dentroDoMapa(mapa, lat, lon) {
  const g = geometria(mapa);
  return lat <= g.norte && lat >= g.sul && lon >= g.oeste && lon <= g.leste;
}
