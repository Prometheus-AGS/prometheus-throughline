import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export function fail(message) { throw new Error(message); }
export function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
const resource = name => new URL('../schemas/' + name, import.meta.url);
export const catalog = freeze(JSON.parse(readFileSync(resource('catalog-v1.json'))));
export const registrySchema = freeze(JSON.parse(readFileSync(resource('registry-v1.schema.json'))));
// Trust includes the installed implementation and declaration contracts.
export const implementation = sha(Buffer.concat([
  ...['contracts','files','registry','runtime','wiring'].map(name => readFileSync(new URL(name + '.mjs', import.meta.url))),
  readFileSync(resource('catalog-v1.json')), readFileSync(resource('registry-v1.schema.json'))
]));

export function assertSchema(value, schema, path = 'value') {
  const invalid = reason => fail(path + ': ' + reason);
  if (Object.hasOwn(schema,'const') && value !== schema.const) invalid('unexpected constant');
  if (schema.enum && !schema.enum.includes(value)) invalid('unsupported value');
  if (schema.oneOf) {
    let matches = 0;
    for (const alternative of schema.oneOf) {
      try { assertSchema(value, alternative, path); matches++; } catch {}
    }
    if (matches !== 1) invalid('entry does not match exactly one supported v1 declaration');
  }
  switch (schema.type) {
    case 'object':
      if (!value || Array.isArray(value) || typeof value !== 'object') invalid('expected object');
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(schema.properties,key)) invalid('forbidden field ' + key);
        assertSchema(value[key],schema.properties[key],path + '.' + key);
      }
      for (const key of schema.required ?? []) if (!Object.hasOwn(value,key)) invalid('missing ' + key);
      break;
    case 'array':
      if (!Array.isArray(value) || value.length > schema.maxItems || value.length < (schema.minItems ?? 0)) invalid('invalid list length');
      if (schema.uniqueItems && new Set(value).size !== value.length) invalid('duplicate list item');
      value.forEach((item,index) => assertSchema(item,schema.items,path + '[' + index + ']'));
      break;
    case 'string':
      if (typeof value !== 'string' || value.length > (schema.maxLength ?? Infinity) || value.length < (schema.minLength ?? 0)) invalid('invalid text length or type');
      if (schema.pattern && !(new RegExp(schema.pattern).test(value))) invalid('invalid identifier');
      break;
    case 'integer':
      if (!Number.isSafeInteger(value) || value < schema.minimum || value > schema.maximum) invalid('integer outside bounds');
      break;
    case 'boolean':
      if (typeof value !== 'boolean') invalid('expected boolean');
      break;
  }
}
export function contract(point) {
  if (!Object.hasOwn(catalog.points,point)) fail('unsupported lifecycle point');
  return catalog.points[point];
}
export function mergePresentation(point, projection, delta) {
  const schema = contract(point).delta;
  assertSchema(projection,schema,'projection');
  assertSchema(delta,schema,'filter delta');
  const result = {};
  for (const field of Object.keys(schema.properties)) {
    if (Object.hasOwn(delta,field)) result[field] = structuredClone(delta[field]);
    else if (Object.hasOwn(projection,field)) result[field] = structuredClone(projection[field]);
  }
  return freeze(result);
}
export const digestObject = value => sha(JSON.stringify(value));
