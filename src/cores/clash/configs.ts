import { buildDNS } from './dns';
import { buildRoutingRules, buildRuleProviders } from './routing';
import { buildChainOutbound, buildUrlTest, buildWebsocketOutbound } from './outbounds';
import type { Config, Outbound } from '#types/clash';
import { getConfigAddresses, generateRemark, isHttps } from '@utils';
import { sniffer, tun } from './inbounds';
import { getSettings } from '@settings';

type TagGroup = Record<string, string[]>;

async function buildConfig(
    outbounds: Outbound[],
    TagGroups: TagGroup,
    isChain: boolean,
): Promise<Config> {
    const { logLevel, allowLANConnection } = getSettings();

    const groups = Object.keys(TagGroups).filter(key => !!TagGroups[key].length);
    const selectorTags: string[] = [
        ...groups,
        ...groups.flatMap(key => TagGroups[key])
    ];

    const config: Config = {
        'mixed-port': 7890,
        'ipv6': true,
        'allow-lan': allowLANConnection,
        'unified-delay': false,
        'log-level': logLevel.replace('none', 'silent'),
        'mode': 'rule',
        'disable-keep-alive': false,
        'keep-alive-idle': 10,
        'keep-alive-interval': 15,
        'tcp-concurrent': true,
        'geo-auto-update': true,
        'geo-update-interval': 168,
        'external-controller': '127.0.0.1:9090',
        'external-controller-cors': {
            'allow-origins': ['*'],
            'allow-private-network': true
        },
        'external-ui': 'ui',
        'external-ui-url': 'https://github.com/MetaCubeX/metacubexd/archive/refs/heads/gh-pages.zip',
        'profile': {
            'store-selected': true,
            'store-fake-ip': true
        },
        'dns': await buildDNS(isChain),
        'tun': tun,
        'sniffer': sniffer,
        'proxies': outbounds,
        'proxy-groups': [
            {
                'name': '✅ Selector',
                'type': 'select',
                'proxies': selectorTags
            }
        ],
        'rule-providers': buildRuleProviders(),
        'rules': buildRoutingRules(),
        'ntp': {
            'enable': true,
            'server': 'time.cloudflare.com',
            'port': 123,
            'interval': 30
        }
    };

    for (const group of groups) {
        if (TagGroups[group].length) {
            const urlTest = buildUrlTest(group, TagGroups[group]);
            config['proxy-groups'].push(urlTest);
        }
    }

    return config;
}

export async function getClNormalConfig(): Promise<Response> {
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
        const totalPorts = ports.filter(port => domain.endsWith('workers.dev') || isHttps(port));
        const hosts = await getConfigAddresses(domain, false);
        if (upstreamServer && upstreamPort) {
            totalPorts.unshift(upstreamPort);
            hosts.unshift(upstreamServer);
        }

        let protocolIndex = 1;
        for (const port of totalPorts) {
                for (const host of hosts) {
                    if ((port === upstreamPort) !== (host === upstreamServer)) continue;

                    const tag = generateRemark(protocolIndex, port, host, domain, false, false);
                    const outbound = buildWebsocketOutbound(tag, host, port, domain);

                    if (outbound) {
                        outbounds.push(outbound);
                        if (domain === customDomain) {
                            tagGroup['💦 Best Ping D 🚀'].push(tag);
                        } else {
                            tagGroup['💦 Best Ping 🚀'].push(tag);
                        }

                        if (isChain) {
                            const chainTag = generateRemark(protocolIndex, port, host, domain, false, true);
                            const chain = structuredClone(chainOutbound);
                            chain['name'] = chainTag;
                            chain['dialer-proxy'] = tag;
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
        }

    const config = await buildConfig(
        outbounds,
        tagGroup,
        isChain
    );

    return new Response(JSON.stringify(config, null, 4), {
        status: 200,
        headers: {
            'Content-Type': 'application/json',
            'Content-Disposition': `attachment; filename=${_project_SM_}-normal-clash.json`,
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
            'Pragma': 'no-cache',
            'Expires': '0'
        }
    });
}

