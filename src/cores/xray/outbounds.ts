import { XrUdpNoise } from '#types/settings';
import { getSettings } from '@settings';
import {
    isHttps,
    generateWsPath,
    toRange,
    selectSniHost
} from '@utils';

import {
    Outbound,
    StreamSettings,
    Sockopt,
    VlessSettings,
    TlsSettings,
    RealitySettings,
    RawSettings,
    WsSettings,
    HttpupgradeSettings,
    GrpcSettings,
    HttpSocksSettings,
    ShadowsocksSettings,
    VmessSettings,
    Noise,
    FreedomSettings,
    Fingerprint,
    TransportType,
    DomainStrategy,
    Transport,
    FinalMask,
    FragmentPacket,
    XhttpSettings
} from '#types/xray';

function buildOutbound<T>(
    protocol: string,
    tag: string,
    enableMux: boolean,
    settings: T,
    streamSettings?: StreamSettings
): Outbound {
    return {
        protocol,
        mux: enableMux ? {
            enabled: true,
            concurrency: 8,
            xudpConcurrency: 16,
            xudpProxyUDP443: 'reject'
        } : undefined,
        settings: settings,
        streamSettings,
        tag
    } as Outbound;
}

export function buildFreedomOutbound(
    isFragment: boolean,
    isUdpNoises: boolean,
    tag: string,
    length?: string,
    interval?: string,
    packets?: FragmentPacket
): Outbound {
    const { enableTFO, enableIPv6 } = getSettings();
    const freedomSettings: FreedomSettings = {
        domainStrategy: isFragment ? undefined : enableIPv6 ? 'UseIPv4v6' : 'UseIPv4'
    };

    const streamSettings: StreamSettings = {
        sockopt: isFragment ? buildSockopt(true, enableTFO, 'UseIP') : undefined,
        finalmask: buildFinalMask(isFragment, isUdpNoises, length, interval, packets)
    };

    return {
        protocol: 'freedom',
        settings: freedomSettings,
        streamSettings,
        tag
    } satisfies Outbound;
}

export function buildWebsocketOutbound(
    tag: string,
    address: string,
    port: number,
    domain: string,
    isFragment: boolean,
    fragLength?: string,
    fragInterval?: string
): Outbound {
    const {
        vlUUID,
        fingerprint,
        enableTFO,
        enableECH,
        echServerName,
        upstreamParams: { upstreamServer }
    } = getSettings();

    const isTLS = isHttps(port) || address === upstreamServer;
    const { host, sni } = selectSniHost(address, domain);
    const tlsSettings = isTLS ? buildTlsSettings(
        sni,
        fingerprint,
        'http/1.1',
        enableECH && !isFragment,
        echServerName || undefined,
    ) : undefined;

    const streamSettings: StreamSettings = {
        network: 'ws',
        ...buildTransport('ws', 'none', `${generateWsPath()}?ed=2560`, host),
        security: isTLS ? 'tls' : 'none',
        tlsSettings,
        sockopt: buildSockopt(true, enableTFO, 'UseIP'),
        finalmask: buildFinalMask(isFragment, false, fragLength, fragInterval)
    };

    return buildOutbound<VlessSettings>(_VL_, tag, false, {
        vnext: [{
            address,
            port,
            users: [
                {
                    id: vlUUID,
                    encryption: 'none'
                }
            ]
        }]
    }, streamSettings);
}

export function buildChainOutbound(): Outbound | undefined {
    const {
        chainProxyParams: {
            protocol, server: address, port,
            user, pass, password, method, uuid,
            flow, security, type, sni, fp,
            host, path, alpn, pbk, sid, spx,
            headerType, serviceName, mode,
            authority, encryption
        }
    } = getSettings();

    const streamSettings: StreamSettings = {
        network: type || 'raw',
        ...buildTransport(type, headerType, path, host, serviceName, mode, authority),
        security,
        tlsSettings: security === 'tls' ? buildTlsSettings(sni || address, fp, alpn, false, undefined) : undefined,
        realitySettings: security === 'reality' ? buildRealitySettings(sni, fp, pbk, sid, spx) : undefined,
        sockopt: buildSockopt(false, false, 'UseIPv4', 'proxy')
    };

    const enableMux = !(security === 'reality' || type === 'grpc' || type === 'xhttp');

    switch (protocol) {
        case 'http':
        case 'socks':
            return buildOutbound<HttpSocksSettings>(protocol, 'chain', enableMux, {
                servers: [{
                    address,
                    port,
                    users: [{
                        user,
                        pass
                    }]
                }]
            }, streamSettings);

        case _SS_:
            return buildOutbound<ShadowsocksSettings>(protocol, 'chain', enableMux, {
                servers: [{
                    address,
                    port,
                    method,
                    password
                }]
            }, streamSettings);

        case _VL_:
            return buildOutbound<VlessSettings>(protocol, 'chain', enableMux, {
                vnext: [{
                    address,
                    port,
                    users: [{
                        id: uuid,
                        flow: flow,
                        encryption: encryption ?? 'none'
                    }]
                }]
            }, streamSettings);

        case _VM_:
            return buildOutbound<VmessSettings>(protocol, 'chain', enableMux, {
                vnext: [{
                    address,
                    port,
                    users: [{
                        id: uuid,
                        security: 'auto'
                    }]
                }]
            }, streamSettings);

        default:
            return undefined;
    }
}

function buildTransport(
    type: TransportType,
    headerType?: 'http' | 'none',
    path: string = '/',
    host?: string,
    serviceName?: string,
    mode?: string,
    authority?: string,
    extra?: string
): Record<string, Transport> {
    switch (type) {
        case 'tcp':
        case 'raw':
            return {
                rawSettings: {
                    header: headerType === 'http'
                        ? {
                            type: 'http',
                            request: {
                                headers: {
                                    'Host': host?.split(','),
                                    'Accept-Encoding': ['gzip, deflate'],
                                    'Connection': ['keep-alive'],
                                    'Pragma': 'no-cache'
                                },
                                path: path.split(','),
                                method: 'GET',
                                version: '1.1'
                            }
                        }
                        : { type: 'none' }
                } satisfies RawSettings
            };

        case 'ws':
            return {
                wsSettings: {
                    host: host,
                    path: path
                } satisfies WsSettings
            };

        case 'httpupgrade':
            return {
                httpupgradeSettings: {
                    host: host,
                    path: path
                } satisfies HttpupgradeSettings
            };

        case 'grpc':
            return {
                grpcSettings: {
                    authority: authority,
                    multiMode: mode === 'multi',
                    serviceName: serviceName
                } satisfies GrpcSettings
            };

        case 'xhttp':
            const xhttpExtra = JSON.parse(decodeURIComponent(extra ?? '{}'));
            return {
                xhttpSettings: {
                    host: host,
                    path: path,
                    mode: mode || 'auto',
                    extra: xhttpExtra
                } satisfies XhttpSettings
            };

        default:
            return {};
    };
}

function buildSockopt(
    enableHappyEyeballs: boolean,
    tcpFastOpen: boolean,
    domainStrategy?: DomainStrategy,
    dialerProxy?: string
): Sockopt {
    return {
        domainStrategy,
        dialerProxy,
        tcpFastOpen: tcpFastOpen || undefined,
        happyEyeballs: enableHappyEyeballs ? {
            tryDelayMs: 250,
            prioritizeIPv6: false,
            interleave: 2,
            maxConcurrentTry: 4
        } : undefined
    };
}

function buildTlsSettings(
    serverName: string,
    fingerprint: Fingerprint,
    alpn: string,
    enableECH: boolean,
    echServerName?: string
): TlsSettings {
    const { localDNS } = getSettings();
    const echQueryDNS = localDNS === 'localhost' ? '8.8.8.8' : localDNS

    return {
        serverName,
        fingerprint: fingerprint,
        alpn: alpn?.split(','),
        echConfigList: enableECH
            ? echServerName
                ? `${echServerName}+udp://${echQueryDNS}`
                : `udp://${echQueryDNS}`
            : undefined
    }
}

function buildRealitySettings(
    serverName: string,
    fingerprint: Fingerprint,
    publicKey: string,
    shortId: string,
    spiderX: string
): RealitySettings {
    return {
        serverName,
        fingerprint: fingerprint,
        publicKey,
        shortId,
        spiderX,
        show: false,
        allowInsecure: false
    }
}

function buildUDPNoises(panelNoises: XrUdpNoise[]): Noise[] {
    return panelNoises.flatMap(({ type, packet, delay, count }) => {
        const noise: Noise = type === 'rand'
            ? {
                rand: packet,
                randRange: '0-255',
                delay
            }
            : {
                type,
                packet: type === 'array' ? packet.split(',').map(Number) : packet,
                delay
            };

        return Array.from({ length: count }, () => noise);
    });
}

function buildFinalMask(
    isFragment: boolean,
    isUdpNoise: boolean,
    fragLength?: string,
    fragDelay?: string,
    fragPacket?: FragmentPacket
): FinalMask | undefined {
    if (!isFragment && !isUdpNoise) return;
    const {
        fragmentPackets,
        fragmentLengthMin,
        fragmentLengthMax,
        fragmentDelayMin,
        fragmentDelayMax,
        fragmentMaxSplitMin,
        fragmentMaxSplitMax,
        xrayUdpNoises
    } = getSettings();

    return {
        tcp: isFragment ? [
            {
                type: 'fragment',
                settings: {
                    packets: fragPacket || fragmentPackets,
                    length: fragLength || toRange(fragmentLengthMin, fragmentLengthMax) as string,
                    delay: fragDelay || toRange(fragmentDelayMin, fragmentDelayMax) as string,
                    maxSplit: toRange(fragmentMaxSplitMin, fragmentMaxSplitMax)
                }
            }
        ] : undefined,
        udp: isUdpNoise ? [
            {
                type: 'noise',
                settings: {
                    reset: '30-60',
                    noise: buildUDPNoises(xrayUdpNoises)
                }
            }
        ] : undefined
    }
}