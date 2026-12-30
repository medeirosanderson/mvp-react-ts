#!/usr/bin/env python3
"""Regressão da instalação real: memória, persistência, portas e HTTP local.

Executar na VM dentro de infra/aws, como root. Não imprime variáveis de ambiente.
"""
import json
import os
import subprocess
import urllib.request
from pathlib import Path

os.chdir(Path(__file__).resolve().parent)
os.environ['COMPOSE_PROJECT_NAME'] = 'biosdeck'


def run(*args):
    return subprocess.check_output(args, text=True).strip()


records = {}
for service, limit in [('banco', 512), ('api', 768)]:
    container_id = run('docker', 'compose', 'ps', '-q', service)
    assert container_id, f'{service} não está rodando'
    # O objeto completo fica apenas no processo local; o relatório exclui Env.
    item = json.loads(run('docker', 'inspect', container_id))[0]
    host = item['HostConfig']
    assert host['Memory'] == limit * 1024**2, f'Limite incorreto: {service}'
    assert host['MemorySwap'] == host['Memory'], f'Swap ilimitado: {service}'
    assert item['State']['Running'] and not item['State']['OOMKilled']
    assert item['RestartCount'] == 0, f'{service} reiniciou inesperadamente'
    assert host['RestartPolicy']['Name'] == 'unless-stopped'
    assert host['LogConfig']['Config']['max-size'] == '10m'
    bindings = host.get('PortBindings') or {}
    if service == 'banco':
        assert not bindings, 'PostgreSQL publicado no host'
        assert item['State']['Health']['Status'] == 'healthy'
        assert any(m['Type'] == 'volume' and m['Destination'] == '/var/lib/postgresql/data'
                   for m in item['Mounts']), 'Banco sem volume persistente'
    else:
        assert set(bindings) == {'8080/tcp'}
        assert bindings['8080/tcp'] == [{'HostIp': '127.0.0.1', 'HostPort': '8080'}]
    records[service] = {'container': item['Name'], 'memory_limit_mib': limit,
                        'running': True, 'oom_killed': False, 'restarts': 0}

meminfo = dict(line.split(':', 1) for line in Path('/proc/meminfo').read_text().splitlines())
host_mib = int(meminfo['MemTotal'].split()[0]) // 1024
assert 512 + 768 + 384 <= host_mib, 'Orçamento sem margem para sistema e Docker'
with urllib.request.urlopen('http://127.0.0.1:8080/api/status', timeout=10) as response:
    body = json.load(response)
    assert response.status == 200 and body.get('mensagem')
records['http_status'] = 200
records['host_memory_mib'] = host_mib
print(json.dumps(records, ensure_ascii=False))
