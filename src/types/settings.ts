export interface KvSettings {
    localDNS: string;
    antiSanctionDNS: string;
    fakeDNS: boolean;
    enableIPv6: boolean;
    allowLANConnection: boolean;
    logLevel: LogLevel;
    customDomain: string;
    remoteDNS: string;
    remoteDnsHost: DnsHost;
    upstreamProxy: string;
    upstreamParams: UpstreamProxy;
    chainProxy: string;
    chainProxyParams: any;
    cleanIPs: string[];
    customCdnAddrs: string[];
    customCdnHost: string;
    customCdnSni: string;
    bestPingInterval: number;
    ports: number[];
    fingerprint: Fingerprint;
    enableTFO: boolean;
    fragmentMode: FragmentMode;
    fragmentLengthMin: number;
    fragmentLengthMax: number;
    fragmentDelayMin: number;
    fragmentDelayMax: number;
    fragmentPackets: FragmentPacket;
    fragmentMaxSplitMin?: number;
    fragmentMaxSplitMax?: number;
    enableECH: boolean;
    echServerName: string;
    bypassIran: boolean;
    bypassChina: boolean;
    bypassRussia: boolean;
    bypassOpenAi: boolean;
    bypassGoogleAi: boolean;
    bypassMicrosoft: boolean;
    bypassOracle: boolean;
    bypassDocker: boolean;
    bypassAdobe: boolean;
    bypassEpicGames: boolean;
    bypassIntel: boolean;
    bypassAmd: boolean;
    bypassNvidia: boolean;
    bypassAsus: boolean;
    bypassHp: boolean;
    bypassLenovo: boolean;
    blockAds: boolean;
    blockPorn: boolean;
    blockUDP443: boolean;
    blockMalware: boolean;
    blockPhishing: boolean;
    blockCryptominers: boolean;
    customBypassRules: string[];
    customBlockRules: string[];
    customBypassSanctionRules: string[];
    xrayUdpNoises: XrUdpNoise[];
    customSubs: string[];
    customConfigs: string[];
    remoteSettings: string;
    panelVersion: string;
}

export interface TelegramBot {
    telegramBotToken: string;
    telegramUserId: string;
}

export interface EmbededSettings {
    accID: string;
    accEmail: string;
    apiToken: string;
    vlUUID: string;
    securePath: string;
    proxyIpMode: string;
    proxyIPs: string[];
    prefixes: string[];
    fallback: string;
    mainDomain: string;
    deployType?: string;
}

export interface MainSettings extends Omit<EmbededSettings,
    | 'accID'
    | 'apiToken'
    | 'accEmail'
    | 'mainDomain'
> { }

export interface SharedSettings extends
    Pick<EmbededSettings,
        | 'proxyIpMode'
        | 'proxyIPs'
        | 'prefixes'
        | 'fallback'
    >,
    Omit<KvSettings,
        | 'remoteSettings'
        | 'customDomain'
        | 'panelVersion'
    > { }

export interface PanelSettings extends KvSettings, MainSettings { };
export interface ReqSettings {
    httpPorts: number[];
    httpsPorts: number[];
    client: string;
    origin: string;
    pathname: string;
    hostname: string;
    searchParams: URLSearchParams;
}

export type LogLevel = 'none' | 'warning' | 'error' | 'info' | 'debug';
export type FragmentMode = 'custom' | 'low' | 'medium' | 'high';
export type FragmentPacket = 'tlshello' | '1-1' | '1-2' | '1-3' | '1-5';
export type Fingerprint =
    | 'chrome'
    | 'firefox'
    | 'safari'
    | 'ios'
    | 'android'
    | 'edge'
    | '360'
    | 'qq'
    | 'random'
    | 'randomized';

export interface UpstreamProxy {
    upstreamServer?: string;
    upstreamPort?: number;
}

export interface DnsHost {
    host: string;
    isDomain: boolean;
    ipv4: string[];
    ipv6: string[];
}

export interface XrUdpNoise {
    type: 'rand' | 'str' | 'base64' | 'hex' | 'array';
    packet: string;
    delay: string;
    count: number;
}

interface ClientCategory {
    core: 'xray' | 'sing-box' | 'clash';
    clients: string[];
}

export interface SubsCategory {
    label: 'Normal' | 'Fragment' | 'Raw';
    categories: ClientCategory[];
}

export type Subscription = Record<string, SubsCategory>;

export interface Client {
    name: string;
    minVer: string;
    source: string;
    b64Url: string;
}