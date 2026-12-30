import { useState } from 'react';
import { CheckCircle2, Copy, Loader2, Play, Terminal } from 'lucide-react';
import { toast } from 'sonner';
import { AGENT_SNIPPETS, MCP_ENDPOINT, MCP_TOOLS_CATALOG } from '../lib/constants';
import { callMcpTool, pingMcpMeta, type McpCallResponse } from '../lib/mcpClient';

export function McpView() {
  const [agentTab, setAgentTab] = useState(AGENT_SNIPPETS[0].id);
  const [selectedTool, setSelectedTool] = useState(MCP_TOOLS_CATALOG[1].name);
  const [argsJson, setArgsJson] = useState(JSON.stringify(MCP_TOOLS_CATALOG[1].args, null, 2));
  const [includePreview, setIncludePreview] = useState(true);
  const [running, setRunning] = useState(false);
  const [response, setResponse] = useState<McpCallResponse | null>(null);
  const [pingResult, setPingResult] = useState<{ ok: boolean; latencyMs: number } | null>(null);

  const activeAgent = AGENT_SNIPPETS.find((a) => a.id === agentTab) || AGENT_SNIPPETS[0];

  const handleSelectTool = (name: string) => {
    const tool = MCP_TOOLS_CATALOG.find((t) => t.name === name);
    setSelectedTool(name);
    if (tool) setArgsJson(JSON.stringify(tool.args, null, 2));
  };

  const handlePing = async () => {
    const res = await pingMcpMeta();
    setPingResult({ ok: res.ok, latencyMs: res.latencyMs });
    toast[res.ok ? 'success' : 'error'](
      res.ok ? `MCP 端点在线 (${res.latencyMs}ms)` : 'MCP 连接失败',
    );
  };

  const handleRunTool = async () => {
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(argsJson || '{}') as Record<string, unknown>;
    } catch {
      toast.error('参数 JSON 格式不正确');
      return;
    }
    if (includePreview && selectedTool.startsWith('search_')) {
      parsed.include_preview = true;
    }
    setRunning(true);
    const res = await callMcpTool(selectedTool, parsed);
    setResponse(res);
    setRunning(false);
    if (res.ok) toast.success(`调用成功 · ${res.latencyMs}ms`);
    else toast.error(res.error || '调用失败');
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(() => toast.success(`已复制${label}`));
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 md:px-6 py-7 pb-24 lg:pb-14 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hair)] pb-5">
        <div>
          <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.16em] text-[var(--depth)]">
            LIVE STREAMABLE HTTP · ZERO INSTALL
          </p>
          <h1 className="mt-1 font-display text-[clamp(2rem,4vw,3.1rem)] leading-none text-[var(--text-ink)]">
            Remote MCP 实时调试台
          </h1>
          <p className="mt-2 text-[13px] text-[var(--text-muted)]">
            免 API Key、免克隆 6.8 GB 本地库，直接在浏览器内实测调用公开 MCP 工具并查看多模态返回图。
          </p>
        </div>

        <button
          type="button"
          onClick={handlePing}
          className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--depth)]/40 bg-[var(--depth-soft)] px-4 text-[12px] font-medium text-[var(--depth)] hover:bg-[var(--depth)] hover:text-white transition-colors cursor-pointer"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {pingResult ? (pingResult.ok ? `在线 · ${pingResult.latencyMs}ms` : '连接异常') : '检测端点连通性'}
        </button>
      </div>

      {/* Endpoint bar */}
      <div className="atelier-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--accent)]">
            <Terminal className="h-4 w-4" />
          </span>
          <code className="truncate font-mono-tech text-[13.5px] text-[var(--text-ink)]">{MCP_ENDPOINT}</code>
        </div>
        <button
          type="button"
          onClick={() => copyText(MCP_ENDPOINT, '端点 URL')}
          className="flex h-8.5 items-center gap-1.5 rounded-full bg-[var(--text-ink)] px-4 text-[12px] font-semibold text-[var(--bg-canvas)] cursor-pointer"
        >
          <Copy className="h-3.5 w-3.5" /> 复制端点地址
        </button>
      </div>

      {/* Interactive Playground */}
      <section className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="atelier-card p-4 space-y-3">
          <p className="font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
            选择工具 · 8 Read-Only Tools
          </p>
          <div className="space-y-1.5">
            {MCP_TOOLS_CATALOG.map((tool) => (
              <button
                key={tool.name}
                type="button"
                onClick={() => handleSelectTool(tool.name)}
                className={`w-full rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                  selectedTool === tool.name
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hair)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                }`}
              >
                <p className={`font-mono-tech text-[12px] font-semibold ${selectedTool === tool.name ? 'text-[var(--accent)]' : 'text-[var(--text-ink)]'}`}>
                  {tool.name}
                </p>
                <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)] line-clamp-2">{tool.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="atelier-card flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hair)] px-4 py-3">
            <span className="font-mono-tech text-[12px] font-semibold text-[var(--text-ink)]">
              tools/call → {selectedTool}
            </span>
            <div className="flex items-center gap-3">
              {selectedTool.startsWith('search_') && (
                <label className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includePreview}
                    onChange={(e) => setIncludePreview(e.target.checked)}
                    className="h-3.5 w-3.5"
                  />
                  返回预览图
                </label>
              )}
              <button
                type="button"
                disabled={running}
                onClick={handleRunTool}
                className="flex h-8.5 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[12px] font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
              >
                {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                执行测试调用
              </button>
            </div>
          </div>

          <div className="border-b border-[var(--border-hair)] p-4">
            <label className="block space-y-1">
              <span className="font-mono-tech text-[10.5px] uppercase text-[var(--text-faint)]">Arguments (JSON)</span>
              <textarea
                rows={4}
                value={argsJson}
                onChange={(e) => setArgsJson(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)] p-3 font-mono-tech text-[12px] text-[var(--text-ink)] outline-none focus:border-[var(--accent)]"
              />
            </label>
          </div>

          <div className="flex-1 space-y-4 p-4">
            {!response ? (
              <p className="py-12 text-center text-[13px] text-[var(--text-faint)]">
                点击「执行测试调用」，将直接从浏览器向公开 MCP 端点发送 JSON-RPC 请求并实时显示结果。
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between text-[12px]">
                  <span className={response.ok ? 'font-medium text-[var(--ok)]' : 'font-medium text-[var(--accent)]'}>
                    {response.ok ? `HTTP ${response.status} · 成功` : `失败：${response.error}`}
                  </span>
                  <span className="font-mono-tech text-[var(--text-faint)]">{response.latencyMs} ms</span>
                </div>

                {response.previewImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {response.previewImages.map((img, i) => (
                      <img
                        key={i}
                        src={`data:${img.mimeType};base64,${img.data}`}
                        alt={`MCP 预览 ${i + 1}`}
                        className="aspect-[3/2] w-full rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] object-cover"
                      />
                    ))}
                  </div>
                )}

                <pre className="max-h-[340px] overflow-auto rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)] p-3.5 font-mono-tech text-[11.5px] leading-relaxed text-[var(--text-ink)]">
                  {JSON.stringify(response.parsedTextJson ?? response.rawResponse, null, 2)}
                </pre>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Agent Configuration Tabs */}
      <section className="atelier-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hair)] px-4 py-3">
          <div className="flex flex-wrap gap-1">
            {AGENT_SNIPPETS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setAgentTab(s.id)}
                className={`rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
                  agentTab === s.id ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => copyText(activeAgent.code, `${activeAgent.label} 配置`)}
            className="flex h-8 items-center gap-1 rounded-full border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-3 text-[12px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" /> 复制配置
          </button>
        </div>
        <div className="p-4 space-y-2">
          <p className="text-[12.5px] text-[var(--text-muted)]">{activeAgent.desc}</p>
          <pre className="overflow-x-auto rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)] p-4 font-mono-tech text-[12px] leading-relaxed text-[var(--text-ink)]">
            {activeAgent.code}
          </pre>
        </div>
      </section>
    </div>
  );
}
