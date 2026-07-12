import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Issues } from "./pages/Issues";
import { IssueDetail } from "./pages/IssueDetail";
import { TestCases } from "./pages/TestCases";
import { TestCaseDetail } from "./pages/TestCaseDetail";
import { Documents } from "./pages/Documents";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="issues" element={<Issues />} />
          <Route path="issues/:id" element={<IssueDetail />} />
          <Route path="test-cases" element={<TestCases />} />
          <Route path="test-cases/:id" element={<TestCaseDetail />} />
          <Route path="documents" element={<Documents />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
