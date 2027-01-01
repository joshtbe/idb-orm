import { Dict, GlobalThis, Primitive } from "../typing/util-types";

/* eslint-disable @typescript-eslint/no-wrapper-object-types */
export type JavaScriptPrimitive =
    | number
    | string
    | null
    | undefined
    | boolean
    | bigint;

/**'
 * Error Types supported by `structuredClone()`
 */
export type ErrorTypes =
    | Error
    | EvalError
    | RangeError
    | ReferenceError
    | SyntaxError
    | TypeError
    | URIError;

/**
 * Types that correspond to a {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/TypedArray|Typed Array} structure.
 */
export type TypedArray =
    | Int8Array
    | Uint8Array
    | Uint8ClampedArray
    | Int16Array
    | Uint16Array
    | Int32Array
    | Uint32Array
    | Float16Array
    | Float32Array
    | Float64Array
    | BigInt64Array
    | DataView
    | BigUint64Array;

/**
 * All base JS types storable by `structuredClone()`
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm#supported_types
 */
export type JavaScriptStorable =
    | IndexedDbStorable[]
    | ArrayBuffer
    | Boolean
    | Date
    | Map<IndexedDbStorable, IndexedDbStorable>
    | Number
    | RegExp
    | Set<IndexedDbStorable>
    | String
    | TypedArray
    | JavaScriptPrimitive;

/**
 * All WebAPI types storable by `structuredClone()`.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm#webapi_types
 *
 * Some classes are omitted due to lack of browser support.
 */
export type WebAPIStorable =
    | AudioData
    | Blob
    | CryptoKey
    | DOMException
    | DOMMatrix
    | DOMMatrixReadOnly
    | DOMPoint
    | DOMPointReadOnly
    | DOMQuad
    | DOMRect
    | DOMRectReadOnly
    | EncodedAudioChunk
    | EncodedVideoChunk
    | File
    | FileList
    | FileSystemDirectoryHandle
    | FileSystemHandle
    | ImageBitmap
    | RTCCertificate
    | RTCEncodedAudioFrame
    | RTCEncodedVideoFrame
    | VideoFrame
    | WebTransportError;

/**
 * All of the types that are supported by the `structuredClone()` deep copy algorithm.
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm|Structured Clone Algorithm}
 * Some WebAPI types from the list are omitted as they are not widely supported.
 */
export type IndexedDbStorable =
    | JavaScriptStorable
    | WebAPIStorable
    | ErrorTypes
    | { [key: string | number]: IndexedDbStorable };

type WidenToMember<T, U> = U extends unknown
    ? T extends U
        ? U extends infer M
            ? Exclude<U, M> extends never
                ? U
                : never
            : never
        : never
    : never;

type AsStorableError<T extends Error> = Error extends T
    ? T
    : WidenToMember<T, ErrorTypes>;

type AsStorableWeb<T extends WebAPIStorable> = T extends File
    ? File
    : T extends FileSystemDirectoryHandle
      ? FileSystemDirectoryHandle
      : T extends WebTransportError
        ? WebTransportError
        : T extends DOMRect
          ? DOMRect
          : T extends DOMPoint
            ? DOMPoint
            : T extends DOMMatrix
              ? DOMMatrix
              : WidenToMember<T, WebAPIStorable>;

type AsStorableJavaScript<T extends JavaScriptStorable> = T extends Primitive
    ? T
    : T extends Map<infer K, infer V>
      ? Map<AsStorable<K>, AsStorable<V>>
      : T extends Set<infer V>
        ? Set<AsStorable<V>>
        : T extends Array<infer V>
          ? AsStorable<V>[]
          : WidenToMember<T, JavaScriptStorable>;

/**
 * Coerces a Typescript type to one that can be stored in IndexedDB.
 *
 * This is because subtypes are transformed by `structuredClone` into the base type.
 * @see {@link IndexedDbStorable} for a list of all valid types.
 */
export type AsStorable<T> = T extends IndexedDbStorable
    ? T extends JavaScriptStorable
        ? AsStorableJavaScript<T>
        : T extends WebAPIStorable
          ? AsStorableWeb<T>
          : T extends Error
            ? AsStorableError<T>
            : T extends object
              ? { [K in Exclude<keyof T, symbol>]: AsStorable<T[K]> }
              : //   All other cases
                WidenToMember<T, IndexedDbStorable>
    : never;

export type StorableKey =
    // Errors
    | "Error"
    | "EvalError"
    | "RangeError"
    | "ReferenceError"
    | "SyntaxError"
    | "TypeError"
    | "URIError"
    // Typed arrays
    | "Int8Array"
    | "Uint8Array"
    | "Uint8ClampedArray"
    | "Int16Array"
    | "Uint16Array"
    | "Int32Array"
    | "Uint32Array"
    | "Float16Array"
    | "Float32Array"
    | "Float64Array"
    | "BigInt64Array"
    | "BigUint64Array"
    // Misc
    | "DataView"
    | "Number"
    | "RegExp"
    | "Date"
    | "ArrayBuffer"
    | "Map"
    | "Set"
    | "Boolean"
    | "String"
    // Web API
    | "AudioData"
    | "Blob"
    | "CryptoKey"
    | "DOMException"
    | "DOMMatrix"
    | "DOMMatrixReadOnly"
    | "DOMPoint"
    | "DOMPointReadOnly"
    | "DOMQuad"
    | "DOMRect"
    | "DOMRectReadOnly"
    | "EncodedAudioChunk"
    | "EncodedVideoChunk"
    | "File"
    | "FileList"
    | "FileSystemDirectoryHandle"
    | "FileSystemHandle"
    | "ImageBitmap"
    | "RTCCertificate"
    | "RTCEncodedAudioFrame"
    | "RTCEncodedVideoFrame"
    | "VideoFrame"
    | "WebTransportError";

export type ValidConstructors = GlobalThis<StorableKey>;

export type ValidPrimaryKey =
    | string
    | Date
    | number
    | ArrayBuffer
    | TypedArray
    | ValidPrimaryKey[];

export type IDBDict = Dict<IndexedDbStorable>;
