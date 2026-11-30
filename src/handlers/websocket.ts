import { HttpStatus } from '@common';
import { VlOverWSHandler } from '@protocols/vless';
import { getGlobals } from '@settings';
import { fallback } from './utils';

export async function handleWebsocket(request: Request): Promise<Response> {
    const { pathname } = getGlobals();
    const protocol = pathname.split('/')[1];

    try {
        switch (protocol) {
            case 'vl':
                return VlOverWSHandler(request);

            default:
                return fallback(request);
        }
    } catch (error) {
        return new Response('Bad Request', { status: HttpStatus.BAD_REQUEST });
    }
}