import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import MockDraftPage from "@/pages/mock-draft-refactored";
import DraftReviewPage from "@/pages/draft-review";
import DraftSummaryPage from "@/pages/draft-summary";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={MockDraftPage} />
      <Route path="/mock-draft" component={MockDraftPage} />
      <Route path="/draft-review/:sessionId" component={DraftReviewPage} />
      <Route path="/draft-summary/:sessionId" component={DraftSummaryPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
