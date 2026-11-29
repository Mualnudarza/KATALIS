import { useEffect, useState } from "react";
import {
  LayoutGrid,
  GitBranch,
  Shapes,
  Mic,
  Sun,
  Moon,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import BrandMark from "./components/BrandMark";
import BpmnWorkspaceView from "./components/BpmnWorkspaceView";
import DrawioWorkspaceView from "./components/DrawioWorkspaceView";
import { useThemeMode } from "./ThemeContext";
import brandLogo from "../assets/brand-logo.png";

export default function App() {
  const { mode, toggleMode } = useThemeMode();
  const [nav, setNav] = useState("hub"); // "hub" | "bpmn" | "drawio"
  const [externalApps, setExternalApps] = useState([]);
  const [appStatus, setAppStatus] = useState({});

  useEffect(() => {
    const tool = new URLSearchParams(window.location.search).get("tool");
    if (tool === "bpmn" || tool === "drawio") {
      setNav(tool);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/apps-registry.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((apps) => {
        if (!active || !Array.isArray(apps)) return;
        setExternalApps(apps);
        apps.forEach((app) => {
          if (!app.healthUrl) return;
          fetch(app.healthUrl, { mode: "cors" })
            .then((res) => {
              if (active) {
                setAppStatus((prev) => ({ ...prev, [app.id]: res.ok ? "online" : "degraded" }));
              }
            })
            .catch(() => {
              if (active) {
                setAppStatus((prev) => ({ ...prev, [app.id]: "offline" }));
              }
            });
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const buildAppUrl = (rawUrl) => {
    try {
      const u = new URL(rawUrl);
      u.searchParams.set("theme", mode);
      return u.toString();
    } catch {
      return rawUrl;
    }
  };

  const primaryExternal = externalApps[0];
  const primaryStatus = primaryExternal ? appStatus[primaryExternal.id] || "checking" : "checking";

  return (
    <div className="min-h-screen bg-body text-primary p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar (Uniform with RESMEET Astryx Design) */}
        <header className="bg-surface border border-border rounded-lg p-3 md:px-5 md:py-3.5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Left: Brand Identity */}
            <div className="flex flex-col gap-0.5">
              <div
                onClick={() => setNav("hub")}
                className="cursor-pointer"
                title="Kembali ke Portal Hub"
              >
                <BrandMark />
              </div>
              <p className="text-[11px] text-secondary mt-0.5">
                Portal Terpadu Instrumen Analisis &amp; Kebutuhan Bisnis
              </p>
            </div>

            {/* Center: Navigation Tabs */}
            <nav className="flex flex-wrap items-center gap-1 bg-muted p-1 rounded-lg border border-border">
              <button
                type="button"
                onClick={() => setNav("hub")}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  nav === "hub"
                    ? "bg-indigo-600 text-white shadow-sm font-semibold"
                    : "text-secondary hover:text-primary hover:bg-surface"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Portal Hub</span>
              </button>

              <button
                type="button"
                onClick={() => setNav("bpmn")}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  nav === "bpmn"
                    ? "bg-indigo-600 text-white shadow-sm font-semibold"
                    : "text-secondary hover:text-primary hover:bg-surface"
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>BPMN 2.0</span>
              </button>

              <button
                type="button"
                onClick={() => setNav("drawio")}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  nav === "drawio"
                    ? "bg-indigo-600 text-white shadow-sm font-semibold"
                    : "text-secondary hover:text-primary hover:bg-surface"
                }`}
              >
                <Shapes className="w-3.5 h-3.5" />
                <span>Draw.io Studio</span>
              </button>

              {primaryExternal && (
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = buildAppUrl(primaryExternal.url);
                  }}
                  className="px-3.5 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer text-secondary hover:text-primary hover:bg-surface"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>RESMEET</span>
                  <span
                    className={`inline-block w-2 h-2 rounded-full ${
                      primaryStatus === "online"
                        ? "bg-emerald-500"
                        : primaryStatus === "offline"
                        ? "bg-rose-500"
                        : "bg-amber-400"
                    }`}
                    title={`Status RESMEET: ${primaryStatus}`}
                  />
                </button>
              )}
            </nav>

            {/* Right: Light/Dark Mode Toggle */}
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                isIconOnly
                label={mode === "light" ? "Aktifkan Mode Gelap" : "Aktifkan Mode Terang"}
                icon={mode === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                onClick={toggleMode}
              />
            </div>
          </div>
        </header>

        {/* VIEW 1: PORTAL HUB */}
        {nav === "hub" && (
          <div className="space-y-6">
            <Card padding={6}>
              <div className="space-y-2">
                <Badge label="Portal Lokal Terpadu" variant="info" />
                <h1 className="text-xl md:text-2xl font-bold text-primary tracking-tight">
                  Satu Portal untuk Instrumen Analisis &amp; Produktivitas BA
                </h1>
                <p className="text-sm text-secondary max-w-3xl">
                  Pilih instrumen pemodelan proses, diagram arsitektur, atau layanan transkripsi rapat RESMEET tanpa perlu login ulang.
                </p>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Card 1: BPMN 2.0 Modeler */}
              <Card padding={6}>
                <div className="flex flex-col h-full justify-between space-y-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center text-accent">
                        <GitBranch className="w-5 h-5" />
                      </div>
                      <Badge label="Siap Digunakan" variant="success" />
                    </div>
                    <h2 className="text-base font-bold text-primary">
                      BPMN 2.0 Modeler &amp; Token Simulator
                    </h2>
                    <p className="text-xs text-secondary leading-relaxed">
                      Kanvas visual standar OMG BPMN 2.0 dengan simulasi eksekusi token dinamis, panel properti teknis, serta ekspor XML dan SVG.
                    </p>
                    <ul className="space-y-1.5 text-xs text-secondary pt-1">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                        <span>Simulasi eksekusi token alur dinamis</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                        <span>Impor &amp; ekspor XML BPMN 2.0 + SVG</span>
                      </li>
                    </ul>
                  </div>
                  <Button
                    variant="primary"
                    width="100%"
                    label="Buka Ruang Kerja BPMN"
                    onClick={() => setNav("bpmn")}
                  />
                </div>
              </Card>

              {/* Card 2: Draw.io Studio */}
              <Card padding={6}>
                <div className="flex flex-col h-full justify-between space-y-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center text-accent">
                        <Shapes className="w-5 h-5" />
                      </div>
                      <Badge label="Siap Digunakan" variant="success" />
                    </div>
                    <h2 className="text-base font-bold text-primary">
                      Draw.io Studio
                    </h2>
                    <p className="text-xs text-secondary leading-relaxed">
                      Editor diagram arsitektur, flowchart, dan ER dalam dua mode: Pure Zero manual penuh atau AI-Assisted terintegrasi.
                    </p>
                    <ul className="space-y-1.5 text-xs text-secondary pt-1">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                        <span>Mode Pure Zero &amp; AI-Assisted</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                        <span>Kompatibel format .drawio, .xml, .svg</span>
                      </li>
                    </ul>
                  </div>
                  <Button
                    variant="primary"
                    width="100%"
                    label="Buka Draw.io Studio"
                    onClick={() => setNav("drawio")}
                  />
                </div>
              </Card>

              {/* Card 3+: External Services from apps-registry.json */}
              {externalApps.map((app) => {
                const status = appStatus[app.id] || "checking";
                const badgeVariant =
                  status === "online" ? "success" : status === "offline" ? "error" : "warning";
                const badgeLabel =
                  status === "online" ? "Online" : status === "offline" ? "Offline" : "Memeriksa...";
                return (
                  <Card key={app.id} padding={6}>
                    <div className="flex flex-col h-full justify-between space-y-5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <img
                            src={brandLogo}
                            alt={app.name}
                            className="w-10 h-10 rounded-lg object-contain border border-border p-1 bg-muted"
                          />
                          <Badge label={badgeLabel} variant={badgeVariant} />
                        </div>
                        <h2 className="text-base font-bold text-primary">{app.name}</h2>
                        <p className="text-xs text-secondary leading-relaxed">{app.description}</p>
                        <ul className="space-y-1.5 text-xs text-secondary pt-1">
                          {(app.features || []).map((feat) => (
                            <li key={feat} className="flex items-center gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <Button
                        variant="primary"
                        width="100%"
                        icon={<ArrowUpRight className="w-4 h-4" />}
                        label={app.buttonLabel || "Buka Aplikasi"}
                        onClick={() => {
                          window.location.href = buildAppUrl(app.url);
                        }}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 2: BPMN 2.0 WORKSPACE */}
        {nav === "bpmn" && <BpmnWorkspaceView />}

        {/* VIEW 3: DRAW.IO STUDIO */}
        {nav === "drawio" && <DrawioWorkspaceView onNavigateHub={() => setNav("hub")} />}

        <footer className="text-center text-xs text-secondary py-4 border-t border-border">
          KATALIS Portal Hub · Astryx Design System · Lokal Docker
        </footer>
      </div>
    </div>
  );
}
