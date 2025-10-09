import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface VerificationStatus {
  inquiryId?: string;
  status: string;
  verified: boolean;
  verifiedAt?: string;
}

export default function PersonaDebugPage() {
  const [manualFetch, setManualFetch] = useState<any>(null);

  const { data, isLoading, error, refetch } = useQuery<VerificationStatus>({
    queryKey: ['/api/persona/status'],
  });

  const handleManualFetch = async () => {
    try {
      const response = await fetch('/api/persona/status', {
        credentials: 'include'
      });
      const json = await response.json();
      setManualFetch({
        status: response.status,
        ok: response.ok,
        data: json
      });
    } catch (err) {
      setManualFetch({
        error: err instanceof Error ? err.message : 'Unknown error'
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Persona API Debug</h1>

        <Card>
          <CardHeader>
            <CardTitle>React Query Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <strong>Loading:</strong> {isLoading ? 'Yes' : 'No'}
            </div>
            <div>
              <strong>Error:</strong> {error ? JSON.stringify(error) : 'None'}
            </div>
            <div>
              <strong>Data:</strong>
              <pre className="mt-2 p-4 bg-gray-100 rounded overflow-auto">
                {JSON.stringify(data, null, 2) || 'null'}
              </pre>
            </div>
            <Button onClick={() => refetch()}>Refetch Query</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Manual Fetch Test</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={handleManualFetch}>
              Fetch /api/persona/status Manually
            </Button>
            {manualFetch && (
              <div>
                <strong>Result:</strong>
                <pre className="mt-2 p-4 bg-gray-100 rounded overflow-auto">
                  {JSON.stringify(manualFetch, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Browser Console</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Open DevTools Console (F12) and check for errors</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
