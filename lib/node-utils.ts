import "server-only";
import { promises as fs } from 'node:fs'
import path from 'node:path'

export const dataDir = path.join(process.cwd(), 'lib', 'data');
export const peopleDir = path.join(dataDir, 'people');

export async function ensureDirs() {
  await fs.mkdir(peopleDir, { recursive: true });
}
export async function writeJSON(filePath: string, data: unknown) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
} 

export async function readAllPeopleJSON(): Promise<any[]> {
  try {
    const files = await fs.readdir(peopleDir);
    const jsons = await Promise.all(
      files.filter(f => f.endsWith('.json')).map(async f => {
        console.log(f);
        return JSON.parse(await fs.readFile(path.join(peopleDir, f), 'utf-8'))
      }
      )
    )
    return jsons;
  } catch (e) {
    return [];
  }
}

export function slugifyName(name: string) {
  return name.replace(/[\/\\\s]+/g, '_');
}

