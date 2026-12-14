import type { CharDataLoaderFn, CharacterJson } from 'hanzi-writer';
import { getCachedStrokeData, setCachedStrokeData } from './storage';

const HANZI_WRITER_CDN = 'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0';

let lastPack:{id:number,data:Promise<Record<string,CharacterJson>>}|undefined;
async function bundled(char:string){
  const id=char.codePointAt(0)!>>8;
  if(lastPack?.id!==id)lastPack={id,data:fetch('/strokes/'+id+'.json').then(r=>r.json())};
  try{return (await lastPack.data)[char];}catch{lastPack=undefined;return null;}
}
export const cachedCharDataLoader: CharDataLoaderFn = (char, onLoad, onError) => {
  void (async () => {
    try {
      const cached = await bundled(char) ?? await getCachedStrokeData(char).catch(()=>null);
      if (cached) {
        onLoad(cached);
        return;
      }

      const encoded = encodeURIComponent(char);
      const res = await fetch(`${HANZI_WRITER_CDN}/${encoded}.json`);
      if (!res.ok) {
        throw new Error(`Stroke data not found for "${char}"`);
      }

      const data = (await res.json()) as CharacterJson;
      await setCachedStrokeData(char, data);
      onLoad(data);
    } catch (err) {
      onError(err);
    }
  })();
};
