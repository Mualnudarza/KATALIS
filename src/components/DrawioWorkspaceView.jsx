import { useEffect, useRef } from "react";
import { DrawioWorkspace } from "../tools/drawio/drawioWorkspace";
import "../styles/drawio.css";

export default function DrawioWorkspaceView({ onNavigateHub }) {
  const containerRef = useRef(null);
  const instanceRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!instanceRef.current) {
      instanceRef.current = new DrawioWorkspace({
        initialTheme: "light",
        onNavigateHub: () => onNavigateHub?.(),
      });
      instanceRef.current.mount(el);
    }
  }, [onNavigateHub]);

  return (
    <div
      ref={containerRef}
      id="view-drawio-workspace"
      className="w-full h-[calc(100vh-140px)] min-h-[600px] rounded-lg border border-border bg-surface overflow-hidden"
    />
  );
}
