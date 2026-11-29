import { useEffect, useRef, useState } from "react";
import BpmnModeler from "bpmn-js/lib/Modeler";
import TokenSimulationModule from "../../lib";
import AddExporter from "@bpmn-io/add-exporter";
import {
  BpmnPropertiesPanelModule,
  BpmnPropertiesProviderModule,
} from "bpmn-js-properties-panel";
import "diagram-js/assets/diagram-js.css";
import "bpmn-js/dist/assets/bpmn-js.css";
import "bpmn-js/dist/assets/bpmn-font/css/bpmn-embedded.css";
import "@bpmn-io/properties-panel/dist/assets/properties-panel.css";
import "@bpmn-io/diagram-js-canvas-lock/assets/canvas-lock.css";
import "../../assets/css/bpmn-js-token-simulation.css";
import "bpmn-js-color-picker/colors/color-picker.css";
import "../styles/bpmn.css";
import KatalisColorPickerModule from "../color-picker";
import KatalisPropertiesExtensionModule from "../properties-panel";
import customTranslate from "../i18n/customTranslate";
import katalisModdle from "../moddle/katalisModdle.json";
import download from "downloadjs";
import {
  SAMPLE_SIMULATION_BPMN,
  CLOSING_CUSTOMER_BPMN,
  BLANK_BPMN,
} from "../templates/templates";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { useThemeMode } from "../ThemeContext";
import {
  Play,
  Square,
  Upload,
  Download,
  FileCode,
  PanelRight,
  Plus,
  ClipboardPaste,
  Image as ImageIcon,
  X,
} from "lucide-react";

function exportDiagramAsPng(svgString, fileName) {
  return new Promise((resolve, reject) => {
    try {
      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(svgString, "image/svg+xml");
      const svgElement = svgDoc.documentElement;
      let width = parseFloat(svgElement.getAttribute("width"));
      let height = parseFloat(svgElement.getAttribute("height"));
      const viewBox = svgElement.getAttribute("viewBox");

      if (viewBox) {
        const parts = viewBox.trim().split(/\s+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          width = parts[2];
          height = parts[3];
        }
      }
      if (!width || !height || Number.isNaN(width) || Number.isNaN(height)) {
        width = 1200;
        height = 800;
      }

      svgElement.setAttribute("width", width);
      svgElement.setAttribute("height", height);
      const serializedSvg = new XMLSerializer().serializeToString(svgDoc);
      const svgBlob = new Blob([serializedSvg], { type: "image/svg+xml;charset=utf-8" });
      const blobUrl = URL.createObjectURL(svgBlob);

      const img = new window.Image();
      img.onload = () => {
        const scale = 2;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(blobUrl);
          reject(new Error("Gagal menginisialisasi canvas 2D"));
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(blobUrl);
        canvas.toBlob((blob) => {
          if (blob) {
            download(blob, fileName, "image/png");
            resolve();
          } else {
            reject(new Error("Gagal menghasilkan PNG"));
          }
        }, "image/png");
      };
      img.onerror = () => {
        URL.revokeObjectURL(blobUrl);
        reject(new Error("Gagal merender SVG ke PNG"));
      };
      img.src = blobUrl;
    } catch (err) {
      reject(err);
    }
  });
}

export default function BpmnWorkspaceView() {
  const { mode } = useThemeMode();
  const canvasRef = useRef(null);
  const propsRef = useRef(null);
  const modelerRef = useRef(null);
  const fileInputRef = useRef(null);

  const [simulating, setSimulating] = useState(false);
  const [showProps, setShowProps] = useState(true);
  const [templateKey, setTemplateKey] = useState("sample");
  const [statusMsg, setStatusMsg] = useState("Siap memodelkan BPMN 2.0");
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedXml, setPastedXml] = useState("");
  const [pasteError, setPasteError] = useState("");

  useEffect(() => {
    if (!canvasRef.current || !propsRef.current) return;

    const modeler = new BpmnModeler({
      container: canvasRef.current,
      additionalModules: [
        BpmnPropertiesPanelModule,
        BpmnPropertiesProviderModule,
        KatalisPropertiesExtensionModule,
        KatalisColorPickerModule,
        TokenSimulationModule,
        AddExporter,
        {
          translate: ["value", customTranslate],
        },
      ],
      moddleExtensions: {
        katalis: katalisModdle,
      },
      propertiesPanel: {
        parent: propsRef.current,
      },
      exporter: {
        name: "KATALIS",
        version: "2.0.0",
      },
    });

    modelerRef.current = modeler;

    const syncGrid = (viewbox) => {
      const el = canvasRef.current;
      if (!el) return;
      const vb = viewbox || modeler.get("canvas").viewbox();
      if (!vb || typeof vb.scale !== "number") return;
      const size = Math.max(8, Math.round(20 * vb.scale * 100) / 100);
      const posX = Math.round(-vb.x * vb.scale * 100) / 100;
      const posY = Math.round(-vb.y * vb.scale * 100) / 100;
      el.style.backgroundSize = `${size}px ${size}px`;
      el.style.backgroundPosition = `${posX}px ${posY}px`;
    };

    const eventBus = modeler.get("eventBus");
    eventBus.on("canvas.viewbox.changed", (e) => syncGrid(e.viewbox));

    modeler
      .importXML(SAMPLE_SIMULATION_BPMN)
      .then(() => {
        modeler.get("canvas").zoom("fit-viewport");
        syncGrid();
      })
      .catch(() => {
        setStatusMsg("Gagal memuat diagram awal.");
      });

    return () => {
      modeler.destroy();
      modelerRef.current = null;
    };
  }, []);

  const stopSimulationIfActive = () => {
    if (!simulating || !modelerRef.current) return;
    try {
      modelerRef.current.get("toggleMode").toggleMode();
      setSimulating(false);
    } catch {
      setSimulating(false);
    }
  };

  const loadTemplate = async (key) => {
    const modeler = modelerRef.current;
    if (!modeler) return;
    stopSimulationIfActive();
    setTemplateKey(key);
    const xml =
      key === "blank"
        ? BLANK_BPMN
        : key === "closing"
        ? CLOSING_CUSTOMER_BPMN
        : SAMPLE_SIMULATION_BPMN;
    try {
      await modeler.importXML(xml);
      modeler.get("canvas").zoom("fit-viewport");
      setStatusMsg(key === "blank" ? "Kanvas baru dimuat." : `Template "${key}" dimuat.`);
    } catch {
      setStatusMsg("Gagal memuat template.");
    }
  };

  const handleToggleSim = () => {
    const modeler = modelerRef.current;
    if (!modeler) return;
    try {
      modeler.get("toggleMode").toggleMode();
      setSimulating((prev) => !prev);
    } catch {
      setStatusMsg("Mode simulasi tidak tersedia.");
    }
  };

  const handleExportXml = async () => {
    const modeler = modelerRef.current;
    if (!modeler) return;
    try {
      const { xml } = await modeler.saveXML({ format: true });
      download(xml, "diagram-katalis.bpmn", "application/xml");
      setStatusMsg("Berkas .bpmn diunduh.");
    } catch {
      setStatusMsg("Gagal mengekspor .bpmn.");
    }
  };

  const handleExportSvg = async () => {
    const modeler = modelerRef.current;
    if (!modeler) return;
    try {
      const { svg } = await modeler.saveSVG();
      download(svg, "diagram-katalis.svg", "image/svg+xml");
      setStatusMsg("Berkas .svg diunduh.");
    } catch {
      setStatusMsg("Gagal mengekspor .svg.");
    }
  };

  const handleExportPng = async () => {
    const modeler = modelerRef.current;
    if (!modeler) return;
    try {
      const { svg } = await modeler.saveSVG();
      await exportDiagramAsPng(svg, "diagram-katalis.png");
      setStatusMsg("Berkas .png (2x Retina) diunduh.");
    } catch {
      setStatusMsg("Gagal mengekspor .png.");
    }
  };

  const handleOpenFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || !modelerRef.current) return;
    stopSimulationIfActive();
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        await modelerRef.current.importXML(ev.target.result);
        modelerRef.current.get("canvas").zoom("fit-viewport");
        setStatusMsg(`Berkas "${file.name}" dibuka.`);
      } catch {
        setStatusMsg("Format berkas BPMN tidak valid.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handlePasteImport = async () => {
    const xml = pastedXml.trim();
    if (!xml) {
      setPasteError("Tempelkan kode XML/BPMN terlebih dahulu.");
      return;
    }
    if (!modelerRef.current) return;
    stopSimulationIfActive();
    setPasteError("");
    try {
      await modelerRef.current.importXML(xml);
      modelerRef.current.get("canvas").zoom("fit-viewport");
      setShowPasteModal(false);
      setPastedXml("");
      setStatusMsg("Kode XML/BPMN berhasil dimuat.");
    } catch {
      setPasteError("Kode XML/BPMN tidak valid atau tidak didukung.");
    }
  };

  return (
    <div
      className={`flex flex-col h-[calc(100vh-140px)] min-h-[600px] rounded-lg border border-border bg-surface overflow-hidden ${
        mode === "dark" ? "bpmn-dark bio-theme-parent" : "bio-theme-parent"
      }`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-border bg-muted">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={templateKey}
            onChange={(e) => loadTemplate(e.target.value)}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-primary outline-none"
          >
            <option value="sample">Template: Simulasi Alur Dasar</option>
            <option value="closing">Template: Closing Customer</option>
            <option value="blank">Diagram Baru (Blank)</option>
          </select>

          <Button
            variant="secondary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            label="Baru"
            onClick={() => loadTemplate("blank")}
          />

          <input
            ref={fileInputRef}
            type="file"
            accept=".bpmn,.xml"
            onChange={handleOpenFile}
            className="hidden"
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<Upload className="w-3.5 h-3.5" />}
            label="Buka .bpmn"
            onClick={() => fileInputRef.current?.click()}
          />

          <Button
            variant="secondary"
            size="sm"
            icon={<ClipboardPaste className="w-3.5 h-3.5" />}
            label="Paste XML"
            onClick={() => {
              setPasteError("");
              setShowPasteModal(true);
            }}
          />

          <Button
            variant="secondary"
            size="sm"
            icon={<FileCode className="w-3.5 h-3.5" />}
            label=".bpmn"
            onClick={handleExportXml}
          />

          <Button
            variant="secondary"
            size="sm"
            icon={<Download className="w-3.5 h-3.5" />}
            label=".svg"
            onClick={handleExportSvg}
          />

          <Button
            variant="secondary"
            size="sm"
            icon={<ImageIcon className="w-3.5 h-3.5" />}
            label=".png"
            onClick={handleExportPng}
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-secondary hidden xl:inline">{statusMsg}</span>
          <Button
            variant={simulating ? "destructive" : "primary"}
            size="sm"
            icon={simulating ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            label={simulating ? "Hentikan Simulasi" : "Simulasi Token"}
            onClick={handleToggleSim}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<PanelRight className="w-3.5 h-3.5" />}
            label="Properti"
            onClick={() => setShowProps((prev) => !prev)}
          />
        </div>
      </div>

      {/* Canvas & Properties Panel */}
      <div className="flex-1 flex min-h-0">
        <div
          ref={canvasRef}
          className={`flex-1 h-full min-w-0 ${
            mode === "dark" ? "bpmn-canvas-grid-dark" : "bpmn-canvas-grid-light"
          }`}
        />
        <div
          ref={propsRef}
          className={`w-80 border-l border-border bg-surface text-primary overflow-y-auto ${
            showProps ? "block" : "hidden"
          }`}
        />
      </div>

      {/* Modal Paste XML/BPMN */}
      {showPasteModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-overlay flex items-center justify-center p-4"
        >
          <Card maxWidth={640} width="100%" padding={6} elevation="high">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-primary">
                  Paste Kode XML / BPMN 2.0
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  label="Tutup"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setShowPasteModal(false)}
                />
              </div>
              <textarea
                value={pastedXml}
                onChange={(e) => setPastedXml(e.target.value)}
                rows={10}
                placeholder='<?xml version="1.0" encoding="UTF-8"?>...'
                className="w-full rounded-lg border border-border bg-body p-3 text-xs font-mono text-primary outline-none focus:border-accent"
              />
              {pasteError && (
                <p role="alert" className="text-xs text-error">
                  {pasteError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  label="Batal"
                  onClick={() => setShowPasteModal(false)}
                />
                <Button
                  variant="primary"
                  size="sm"
                  label="Muat ke Kanvas"
                  onClick={handlePasteImport}
                />
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
