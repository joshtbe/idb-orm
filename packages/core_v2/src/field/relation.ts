import { Store } from "../store";

export type RelationMode =
  | "manyToMany"
  | "manyToOne"
  | "oneToMany"
  | "oneToOne"
  | "oneToMaybe"
  | "maybeToOne";

export interface InvertRelationMap extends Record<RelationMode, RelationMode> {
  manyToMany: "manyToMany";
  oneToOne: "oneToOne";
  manyToOne: "oneToMany";
  oneToMany: "manyToOne";
  oneToMaybe: "maybeToOne";
}
export function invertRelationMode<T extends RelationMode>(
  mode: T,
): InvertRelationMap[T] {
  let result: string = mode;
  switch (mode) {
    case "oneToMany":
      result = "manyToOne";
      break;
    case "manyToOne":
      result = "oneToMany";
      break;
    case "oneToMaybe":
      result = "maybeToOne";
      break;
    case "maybeToOne":
      result = "oneToMaybe";
      break;
    default:
      break;
  }
  return result as InvertRelationMap[T];
}
export type InvertRelationMode<T extends RelationMode> = InvertRelationMap[T];

export interface RelationDefinition {
  to: Store;
  mode: RelationMode;
  on: string;
}

export class Relation<T extends RelationDefinition = RelationDefinition> {
  readonly to: T["to"];
  readonly mode: T["mode"];
  readonly on: T["on"];

  constructor(def: T) {
    this.to = def.to;
    this.mode = def.mode;
    this.on = def.on;
  }
}
