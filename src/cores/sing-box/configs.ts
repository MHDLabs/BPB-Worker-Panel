import { Outbound, Config } from '#types/sing-box';
import { getConfigAddresses, generateRemark, isHttps } from '@utils';
import { buildChainOutbound, buildUrlTest, buildWebsocketOutbound } from './outbounds.js';
import { getSettings } from '@settings';
import { buildRoutingRules } from './routing';
import { buildMixedInbound, tun } from './inbounds';
import { buildDNS } from './dns';

type TagGroup = Record<string, string[]>;

async function buildConfig(
    outbounds: Outbound[],
    TagGroups: TagGroup,
    isChain: boolean
): Promise<Config> {
    const { logLevel } = getSettings();

    const groups = Object.keys(TagGroups).filter(group => !!TagGroups[group].length);
    const selectorTags: string[] = [
        ...groups,
        ...groups.flatMap(key => TagGroups[key])
    ];

    const config: Config = {
        log: {
            disabled: logLevel === 'none',
            level: logLevel === 'none' ? undefined : logLevel === 'warning' ? 'warn' : logLevel,
            timestamp: true
        },
        dns: await buildDNS(isChain),
        inbounds: [
            tun,
            buildMixedInbound()
        ],
        outbounds: [
            ...outbounds,
            {
                type: 'selector',
                tag: '✅ Selector',
                outbounds: selectorTags,
                interrupt_exist_connections: false
            },
            {
                type: 'direct',
                tag: 'direct',
                domain_resolver: 'dns-direct'
            }
        ],
        route: buildRoutingRules(),
        ntp: {
            enabled: true,
            server: 'time.cloudflare.com',
            server_port: 123,
            domain_resolver: 'dns-direct',
            interval: '30m',
            write_to_system: false
        },
        experimental: {
            cache_file: {
                enabled: true,
                store_fakeip: true
            },
            clash_api: {
                external_controller: '127.0.0.1:9090',
                external_ui: 'ui',
                default_mode: 'Rule',
                external_ui_download_url: 'https://github.com/MetaCubeX/metacubexd/archive/refs/heads/gh-pages.zip',
                external_ui_download_detour: 'direct'
            }
        }
    };

    for (const group of groups) {
        if (TagGroups[group].length) {
            const urlTest = buildUrlTest(group, TagGroups[group]);
            config.outbounds.push(urlTest);
        }
    }

    return config;
}

export async function getSbCustomConfig(isFragment: boolean): Promise<Response> {
    const {
        chainProxy,
        ports,
        mainDomain,
        customDomain,
        upstreamParams: { upstreamServer, upstreamPort }
    } = getSettings();

    const chainOutbound = chainProxy ? buildChainOutbound() : undefined;
    const isChain = !!chainOutbound;
    const domains = [mainDomain].concatIf(!!customDomain, customDomain);
    const outbounds: Outbound[] = [];

    const tagGroup: TagGroup = {
        '💦 Best Ping 🚀': [],
        '💦 🔗 Best Ping 🚀': [],
        '💦 Best Ping D 🚀': [],
        '💦 🔗 Best Ping D 🚀': [],
    };

    for (const domain of domains) {
        const totalPorts = ports.filter(port => !isFragment && domain.endsWith('workers.dev') || isHttps(port));
        const hosts = await getConfigAddresses(domain, isFragment);
        if (upstreamServer && upstreamPort) {
            totalPorts.unshift(upstreamPort);
            hosts.unshift(upstreamServer);
        }

        let protocolIndex = 1;
        for (const port of totalPorts) {
                for (const host of hosts) {
                    if ((port === upstreamPort) !== (host === upstreamServer)) continue;

                    const tag = generateRemark(protocolIndex, port, host, domain, isFragment, false);
                    const outbound = buildWebsocketOutbound(tag, host, port, domain, isFragment);
                    outbounds.push(outbound);
                    
                    if (domain === customDomain) {
                        tagGroup['💦 Best Ping D 🚀'].push(tag);
                    } else {
                        tagGroup['💦 Best Ping 🚀'].push(tag);
                    }

                    if (isChain) {
                        const chainTag = generateRemark(protocolIndex, port, host, domain, isFragment, true);
                        const chain = structuredClone(chainOutbound);
                        chain.tag = chainTag;
                        chain.detour = tag;
                        outbounds.push(chain);

                        if (domain === customDomain) {
                            tagGroup['💦 🔗 Best Ping D 🚀'].push(chainTag);
                        } else {
                            tagGroup['💦 🔗 Best Ping 🚀'].push(chainTag);
                        }
                    }

                    protocolIndex++;
                }
            }
        }

    const config = await buildConfig(
        outbounds,
        tagGroup,
        isChain
    );

    const fileName = isFragment ? 'fragment' : 'normal';
    return new Response(JSON.stringify(config, null, 4), {
        status: 200,
        headers: {
            'Content-Type': 'application/json',
            'Content-Disposition': `attachment; filename=${_project_SM_}-${fileName}-sing-box.json`,
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
            'Pragma': 'no-cache',
            'Expires': '0'
        }
    });
}

