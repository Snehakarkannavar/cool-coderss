import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Database, CheckCircle2, XCircle } from 'lucide-react';
import { DataConnectorFactory, type SQLConnectionConfig } from '@/lib/connectors';

interface SQLConnectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnect: (data: any) => void;
}

export function SQLConnectionDialog({ open, onOpenChange, onConnect }: SQLConnectionDialogProps) {
  const [config, setConfig] = useState<SQLConnectionConfig>({
    type: 'mysql',
    host: 'localhost',
    port: 3306,
    database: '',
    username: '',
    password: '',
    query: ''
  });
  
  const [testing, setTesting] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [error, setError] = useState<string>('');

  const handleTypeChange = (type: string) => {
    const defaultPorts: Record<string, number> = {
      mysql: 3306,
      postgresql: 5432,
      sqlserver: 1433,
      oracle: 1521
    };
    
    setConfig({
      ...config,
      type: type as any,
      port: defaultPorts[type] || 3306
    });
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    setError('');
    
    try {
      const connector = DataConnectorFactory.createSQLConnector();
      const success = await connector.testConnection();
      
      if (success) {
        setTestResult('success');
      } else {
        setTestResult('error');
        setError('Connection test failed. Please check your credentials.');
      }
    } catch (err: any) {
      setTestResult('error');
      setError(err.message || 'Connection test failed');
    } finally {
      setTesting(false);
    }
  };

  const handleConnect = async () => {
    setConnecting(true);
    setError('');
    
    try {
      const { connector, data } = await DataConnectorFactory.connectToSQL(config);
      onConnect(data);
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || 'Failed to connect and load data');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            Connect to SQL Database
          </DialogTitle>
          <DialogDescription>
            Configure your database connection and import data
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="connection" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="connection">Connection</TabsTrigger>
            <TabsTrigger value="query">Query</TabsTrigger>
          </TabsList>

          <TabsContent value="connection" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="db-type">Database Type</Label>
                <Select value={config.type} onValueChange={handleTypeChange}>
                  <SelectTrigger id="db-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mysql">MySQL</SelectItem>
                    <SelectItem value="postgresql">PostgreSQL</SelectItem>
                    <SelectItem value="sqlserver">SQL Server</SelectItem>
                    <SelectItem value="oracle">Oracle</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="host">Host</Label>
                <Input
                  id="host"
                  value={config.host}
                  onChange={(e) => setConfig({ ...config, host: e.target.value })}
                  placeholder="localhost"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="port">Port</Label>
                <Input
                  id="port"
                  type="number"
                  value={config.port}
                  onChange={(e) => setConfig({ ...config, port: parseInt(e.target.value) })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="database">Database</Label>
                <Input
                  id="database"
                  value={config.database}
                  onChange={(e) => setConfig({ ...config, database: e.target.value })}
                  placeholder="database_name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={config.username}
                  onChange={(e) => setConfig({ ...config, username: e.target.value })}
                  placeholder="root"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={config.password}
                  onChange={(e) => setConfig({ ...config, password: e.target.value })}
                />
              </div>
            </div>

            {testResult && (
              <Alert variant={testResult === 'success' ? 'default' : 'destructive'}>
                <div className="flex items-center gap-2">
                  {testResult === 'success' ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-600">
                        Connection successful!
                      </AlertDescription>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" />
                      <AlertDescription>
                        {error || 'Connection failed'}
                      </AlertDescription>
                    </>
                  )}
                </div>
              </Alert>
            )}

            <Button
              onClick={handleTestConnection}
              disabled={testing || !config.database || !config.username}
              variant="outline"
              className="w-full"
            >
              {testing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Testing Connection...
                </>
              ) : (
                'Test Connection'
              )}
            </Button>
          </TabsContent>

          <TabsContent value="query" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="query">SQL Query (Optional)</Label>
              <Textarea
                id="query"
                value={config.query}
                onChange={(e) => setConfig({ ...config, query: e.target.value })}
                placeholder="SELECT * FROM table_name WHERE condition"
                rows={6}
                className="font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">
                Leave empty to fetch all data from the selected table. Or write a custom SELECT query.
              </p>
            </div>

            <Alert>
              <AlertDescription className="text-xs">
                <strong>Examples:</strong>
                <br />• SELECT * FROM sales WHERE date &gt;= '2025-01-01'
                <br />• SELECT region, SUM(revenue) FROM sales GROUP BY region
                <br />• SELECT * FROM products LIMIT 1000
              </AlertDescription>
            </Alert>
          </TabsContent>
        </Tabs>

        {error && !testResult && (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleConnect}
            disabled={connecting || !config.database || !config.username}
          >
            {connecting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Connecting...
              </>
            ) : (
              'Connect & Import'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
