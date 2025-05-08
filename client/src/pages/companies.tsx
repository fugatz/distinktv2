import { useState } from "react";
import { CompanyProvider } from "@/hooks/use-company";
import { CompanyList } from "@/components/company/company-list";
import { Helmet } from "react-helmet";

export default function CompaniesPage() {
  return (
    <CompanyProvider>
      <div className="container mx-auto py-8">
        <Helmet>
          <title>Companies | Distinkt.co</title>
        </Helmet>
        <CompanyList />
      </div>
    </CompanyProvider>
  );
}