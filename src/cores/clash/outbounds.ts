import { isHttps, generateWsPath, selectSniHost } from '@utils';
import { getSettings } from '@settings';
import {
    BaseOutbound,
    HttpOutbound,
    SocksOutbound,
    ShadowsocksOutbound,
    VlessOutbound,
    WsOpts,
    GrpcOpts,
    HttpOpts,
    VmessOutbound,
    TLS,
    Transport,
    Network,
    Fingerprint,
    URLTest,
    ChainOutbound,
    XhttpOpts
} from '#types/clash';
import { XhttpExtra } from '#types/xray';

function buildOutbound<T>(
    name: string,
    type: string,
    server: string,
    port: number,
    isIPv6: boolean,
    tfo: boolean,
    tls: Partial<TLS>,
    transport: Partial<Transport>,
    fields: Omit<T, keyof BaseOutbound | keyof TLS | keyof Transport>,
): T {
    return {
        'name': name,
        'type': type,
        'server': server.replace(/\[|\]/g, ''),
        'port': port,
        'ip-version': isIPv6 ? 'ipv4-prefer' : 'ipv4',
        'tfo': tfo,
        'udp': false,
        ...fields,
        ...tls,
        ...transport
    } as T;
}

export function buildWebsocketOutbound(
    remark: string,
    address: string,
    port: number,
    domain: string
): VlessOutbound {
    const {
        vlUUID,
        fingerprint,
        enableTFO,
        enableIPv6,
        enableECH,
        echServerName,
        upstreamParams: { upstreamServer }
    } = getSettings();

    const isTLS = isHttps(port) || address === upstreamServer;
    const { host, sni, allowInsecure } = selectSniHost(address, domain);

    const tls = isTLS ? buildTLS(
        'tls',
        allowInsecure,
        sni,
        enableECH,
        echServerName || undefined,
        'http/1.1',
        fingerprint
    ) : {};

    const transport = buildTransport('ws', undefined, generateWsPath(), host, undefined, 2560);

    return buildOutbound<VlessOutbound>(remark, _VL_, address, port, enableIPv6, enableTFO, tls, transport, {
        'uuid': vlUUID,
        'packet-encoding': '',
        'encryption': ''
    });
}

export function buildChainOutbound(): ChainOutbound | undefined {
    const {
        chainProxy,
        chainProxyParams: {
            protocol, server, port, user,
            pass, password, method, uuid,
            flow, security, type, sni, fp,
            host, path, alpn, pbk, sid,
            headerType, serviceName, aid,
            encryption
        }
    } = getSettings();

    const { searchParams } = new URL(chainProxy);
    const ed = searchParams.get('ed');
    const earlyData = ed ? +ed : undefined;

    const tls = buildTLS(security, false, sni || server, false, undefined, alpn, fp, pbk, sid);
    const transport = buildTransport(type, headerType, path, host, serviceName, earlyData);

    switch (protocol) {
        case 'http':
            return buildOutbound<HttpOutbound>('', 'http', server, port, false, false, {}, {}, {
                'username': user,
                'password': pass
            });

        case 'socks':
            return buildOutbound<SocksOutbound>('', 'socks5', server, port, false, false, {}, {}, {
                'username': user,
                'password': pass
            });

        case _SS_:
            return buildOutbound<ShadowsocksOutbound>('', 'ss', server, port, false, false, {}, {}, {
                'cipher': method,
                'password': password
            });

        case _VL_:
            return buildOutbound<VlessOutbound>('', _VL_, server, port, false, false, tls, transport, {
                'uuid': uuid,
                'flow': flow,
                'encryption': encryption?.replace('none', '') ?? ''
            });

        case _VM_:
            return buildOutbound<VmessOutbound>('', _VM_, server, port, false, false, tls, transport, {
                'uuid': uuid,
                'cipher': 'auto',
                'alterId': aid
            });



        default:
            return undefined;
    };
}

export function buildUrlTest(
    name: string,
    proxies: string[],
): URLTest {
    const { bestPingInterval } = getSettings();
    return {
        'name': name,
        'type': 'url-test',
        'proxies': proxies,
        'url': 'https://www.gstatic.com/generate_204',
        'interval': bestPingInterval,
        'tolerance': 50
    };
}

function buildTLS(
    security: 'tls' | 'reality' | 'none',
    allowInsecure: boolean,
    sni: string,
    enableECH: boolean,
    echServerName?: string,
    alpn?: string,
    fingerprint?: Fingerprint,
    publicKey?: string,
    shortID?: string
): Partial<TLS> {
    if (!['tls', 'reality'].includes(security)) return {};
    const common: TLS = {
        'tls': true,
        'servername': sni,
        'client-fingerprint': fingerprint === 'randomized' ? 'random' : fingerprint,
        'skip-cert-verify': allowInsecure
    };

    if (security === 'tls') {
        return {
            ...common,
            'alpn': alpn?.split(','),
            'ech-opts': enableECH ? {
                'enable': true,
                'query-server-name': echServerName
            } : undefined
        };
    } else if (security === 'reality' && publicKey && shortID) {
        return {
            ...common,
            'reality-opts': {
                'public-key': publicKey,
                'short-id': shortID
            }
        };
    } else return {};
}

function buildTransport(
    type: Network,
    headerType?: 'http' | 'none',
    path: string = '/',
    host?: string,
    serviceName?: string,
    earlyData?: number,
    mode?: string,
    extra?: string
): Partial<Transport> {
    path = path?.split('?')[0];

    switch (type) {
        case 'tcp':
            return headerType === 'http' ? {
                'network': 'http',
                'http-opts': {
                    'method': 'GET',
                    'path': path.split(','),
                    'headers': {
                        'Host': host?.split(','),
                        'Connection': ['keep-alive'],
                        'Content-Type': ['application/octet-stream']
                    }
                } satisfies HttpOpts
            } : {
                'network': 'tcp'
            } satisfies Transport;

        case 'ws':
            return {
                'network': 'ws',
                'ws-opts': {
                    'path': path,
                    'max-early-data': earlyData,
                    'early-data-header-name': earlyData ? 'Sec-WebSocket-Protocol' : undefined,
                    'headers': {
                        'Host': host
                    }
                } satisfies WsOpts
            };

        case 'httpupgrade':
            return {
                'network': 'ws',
                'ws-opts': {
                    [`${_V2_}-http-upgrade`]: true,
                    [`${_V2_}-http-upgrade-fast-open`]: true,
                    'path': path,
                    'headers': {
                        'Host': host
                    }
                } satisfies WsOpts
            };

        case 'grpc':
            return {
                'network': 'grpc',
                'grpc-opts': {
                    'grpc-service-name': serviceName
                } satisfies GrpcOpts
            };

        case 'xhttp':
            const xhttpExtra: XhttpExtra = JSON.parse(decodeURIComponent(extra ?? '{}'));
            const { xPaddingBytes, xmux } = xhttpExtra;
            return {
                'network': 'xhttp',
                'xhttp-opts': {
                    'host': host ?? '',
                    'path': path,
                    'mode': mode || 'auto',
                    'x-padding-bytes': xPaddingBytes ?? '100-1000',
                    'reuse-settings': {
                        'max-concurrency': xmux?.maxConcurrency ?? '16-32',
                        'max-connections': xmux?.maxConnections ?? 0,
                        'c-max-reuse-times': xmux?.cMaxReuseTimes ?? 0,
                        'h-max-request-times': xmux?.hMaxRequestTimes ?? '600-900',
                        'h-max-reusable-secs': xmux?.hMaxReusableSecs ?? '1800-3000',
                        'h-keep-alive-period': xmux?.hKeepAlivePeriod ?? 0
                    }
                } satisfies XhttpOpts
            };

        default:
            return {};
    }
}