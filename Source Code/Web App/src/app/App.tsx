import { useEffect } from "react";
import { getRepository } from "./db.js";
import { useAppState } from "./store.js";
import { ComingSoon } from "../screens/ComingSoon.jsx";
import { Detail } from "../screens/Detail.jsx";
import { Home } from "../screens/Home.jsx";
import { Review } from "../screens/Review.jsx";
import { ScanFlow } from "../screens/ScanFlow.jsx";
import { Settings } from "../screens/Settings.jsx";

export function App() {
  const route = useAppState((s) => s.route);
  const toast = useAppState((s) => s.toast);
  const online = useAppState((s) => s.online);
  const session = useAppState((s) => s.session);

  useEffect(() => {
    void getRepository().catch(() => undefined);
  }, []);

  // The scan flow owns scan / results / pick / fix so the frozen frame is one DOM instance throughout.
  const inFlow = route.name === "scan" || ((route.name === "results" || route.name === "pick" || route.name === "fix") && session);
  let screen: React.ReactNode;
  if (inFlow) screen = <ScanFlow />;
  else if (route.name === "results" || route.name === "pick" || route.name === "fix") screen = <Home />;
  else if (route.name === "settings") screen = <Settings />;
  else if (route.name === "review") screen = <Review />;
  else if (route.name === "detail") screen = <Detail scanId={route.scanId} />;
  else if (route.name === "coming-soon") screen = <ComingSoon what={route.what} />;
  else screen = <Home />;

  return (
    <>
      {!online && <div className="banner-offline">Offline — scans are queued until you're back online</div>}
      {screen}
      {toast && <div className="toast" role="status">{toast.message}</div>}
    </>
  );
}
