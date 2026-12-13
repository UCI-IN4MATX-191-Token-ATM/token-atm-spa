import { Base64 } from 'js-base64';

export class TypedArrayHelper {
    public static contactUint8Array(a: Uint8Array<ArrayBuffer>, b: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
        const result = new Uint8Array(a.length + b.length);
        result.set(a);
        result.set(b, a.length);
        return result;
    }

    public static splitUint8Array(
        src: Uint8Array<ArrayBuffer>,
        ind: number
    ): [Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>] {
        return [src.subarray(0, ind), src.subarray(ind)];
    }

    public static Base64toUint8Array(encryptedData: string) {
        return Base64.toUint8Array(encryptedData) as Uint8Array<ArrayBuffer>;
    }
}
