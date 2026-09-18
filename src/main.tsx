import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "leaflet/dist/leaflet.css";
import "./index.css";
import App from "./App.tsx";
import { initAnalytics } from "@/lib/analytics";

// O mais cedo possível, antes do 1º render — `App.tsx` manda os pageviews
// (troca de mapa/diagrama, Tietê/Ribeira) depois que isso já rodou.
initAnalytics();

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);
