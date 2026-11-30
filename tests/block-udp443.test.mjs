import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const read = (rel) => readFileSync(join(root, rel), 'utf8');

const settingsType = read('src/types/settings.ts');
const defaults = read('src/settings/settings.ts');
const kv = read('src/settings/kv.ts');
const xrayRouting = read('src/cores/xray/routing.ts');
const singBoxRouting = read('src/cores/sing-box/routing.ts');
const clashRouting = read('src/cores/clash/routing.ts');
const panelHtml = read('src/assets/panel/index.html');
const panelScript = read('src/assets/panel/script.js');

// Source-contract tests for the restored blockUDP443 (QUIC) setting.
// These assert the shape of the source, not runtime routing behavior:
// generated configs still need the manual inspection described in the
// project docs, because TypeScript sources are not executed here.

describe('blockUDP443 setting (source contract)', () => {
  it('exists in the settings type after blockPorn', () => {
    assert.match(settingsType, /blockPorn: boolean;\n\s+blockUDP443: boolean;/);
  });

  it('defaults to false after blockPorn', () => {
    assert.match(defaults, /blockPorn: false,\n\s+blockUDP443: false,/);
  });

  it('is present in the KV migration whitelist after blockPorn', () => {
    assert.match(kv, /\['blockPorn'\],\n\s+\['blockUDP443'\],/);
  });

  it('is read in Xray routing through the existing getSettings import', () => {
    assert.match(xrayRouting, /import \{ getSettings \} from '@settings';/);
    assert.match(xrayRouting, /const \{ blockUDP443 \} = getSettings\(\);/);
  });

  it('keeps the three-parameter buildRoutingRules signature without isWarp', () => {
    assert.match(
      xrayRouting,
      /export function buildRoutingRules\(\n\s+isChain: boolean,\n\s+isBalancer: boolean,\n\s+isWorkerless: boolean,\n\): RoutingRule\[\] \{/
    );
    assert.doesNotMatch(xrayRouting, /isWarp/);
  });

  it('blocks all UDP for non-workerless configs', () => {
    assert.match(
      xrayRouting,
      /if \(!isWorkerless\) \{\n\s+addRoutingRule\(rules, undefined, undefined, undefined, undefined, 'udp', undefined, 'block', false\);/
    );
  });

  it('blocks only UDP/443 for workerless configs when enabled', () => {
    assert.match(
      xrayRouting,
      /\} else if \(blockUDP443\) \{\n\s+addRoutingRule\(rules, undefined, undefined, undefined, 443, 'udp', undefined, 'block', false\);/
    );
  });

  it('places the UDP/443 block rule before the UDP Noise rules', () => {
    const blockIndex = xrayRouting.indexOf("443, 'udp', undefined, 'block'");
    const noiseIndex = xrayRouting.indexOf("'udp-noise'");
    assert.notEqual(blockIndex, -1);
    assert.notEqual(noiseIndex, -1);
    assert.ok(blockIndex < noiseIndex, 'UDP/443 block must precede udp-noise routing (Xray rules are first-match)');
  });
});

describe('sing-box and Clash keep unconditional UDP rejection', () => {
  it('do not regain Warp-specific blockUDP443 logic', () => {
    assert.doesNotMatch(singBoxRouting, /blockUDP443/);
    assert.doesNotMatch(singBoxRouting, /isWarp/);
    assert.doesNotMatch(clashRouting, /blockUDP443/);
    assert.doesNotMatch(clashRouting, /isWarp/);
  });

  it('sing-box still rejects all UDP', () => {
    assert.match(
      singBoxRouting,
      /addRoutingRule\(rules, 'reject', undefined, undefined, undefined, undefined, 'udp'\);/
    );
  });

  it('Clash still rejects all UDP', () => {
    assert.match(clashRouting, /rules\.push\('NETWORK,udp,REJECT'\);/);
  });
});

describe('panel checkbox and generic load/save mechanism', () => {
  it('keeps the QUIC checkbox in the panel', () => {
    assert.match(panelHtml, /id="blockUDP443" name="blockUDP443"/);
  });

  it('loads checkboxes generically from proxy settings by element id', () => {
    assert.match(
      panelScript,
      /checkboxElements\.forEach\(elm => elm\.checked = proxySettings\[elm\.id\]\)/
    );
  });

  it('saves checkboxes generically as booleans from form state', () => {
    assert.match(panelScript, /form\[elm\.id\] = formData\.has\(elm\.id\);/);
  });
});

describe('removed features are not restored in code', () => {
  it('has no Warp, WireGuard or Trojan code in Xray outbounds or Raw subscriptions', () => {
    const xrayOutbounds = read('src/cores/xray/outbounds.ts');
    const common = read('src/cores/common.ts');
    for (const src of [xrayOutbounds, common]) {
      assert.doesNotMatch(src, /warp/i);
      assert.doesNotMatch(src, /trojan/i);
      assert.doesNotMatch(src, /wireguard/i);
    }
  });

  it('keeps only intentional historical migration handling in kv.ts', () => {
    // Deleting the legacy warpAccounts key and clearing a legacy Trojan
    // chain proxy on version migration are deliberate compatibility
    // steps, not a restoration of those features.
    assert.match(kv, /await env\.kv\.delete\('warpAccounts'\);/);
    assert.match(kv, /\/\^trojan:\/i\.test\(settings\.chainProxy\)/);
    assert.doesNotMatch(kv, /fetchWarpAccounts|buildWarpOutbound|getWarpAccounts/);
  });
});
