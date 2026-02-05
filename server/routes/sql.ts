import type { Express } from "express";
import { z } from "zod";

// SQL Connection Configuration Schema
const SQLConnectionSchema = z.object({
  type: z.enum(["mysql", "postgresql", "sqlserver", "oracle"]),
  host: z.string(),
  port: z.number(),
  database: z.string(),
  username: z.string(),
  password: z.string(),
  query: z.string().optional(),
});

type SQLConnectionConfig = z.infer<typeof SQLConnectionSchema>;

// Store active connections (in production, use a proper connection pool)
const activeConnections = new Map<string, any>();

// Generate connection ID
function generateConnectionId(config: SQLConnectionConfig): string {
  return `${config.type}-${config.host}-${config.database}-${config.username}`;
}

// Simulate SQL query execution (for demo purposes)
// In production, implement actual database drivers
function simulateQuery(config: SQLConnectionConfig, query: string): any[] {
  // Return mock data based on query patterns
  const lowerQuery = query.toLowerCase();
  
  if (lowerQuery.includes("select * from")) {
    // Extract table name
    const tableMatch = query.match(/from\s+(\w+)/i);
    const tableName = tableMatch ? tableMatch[1] : "table";
    
    return [
      {
        id: 1,
        name: "Sample Record 1",
        value: 100,
        date: new Date().toISOString(),
        category: "A",
      },
      {
        id: 2,
        name: "Sample Record 2",
        value: 250,
        date: new Date().toISOString(),
        category: "B",
      },
      {
        id: 3,
        name: "Sample Record 3",
        value: 175,
        date: new Date().toISOString(),
        category: "A",
      },
    ];
  }
  
  if (lowerQuery.includes("count") || lowerQuery.includes("sum")) {
    return [
      {
        total: 525,
        count: 3,
      },
    ];
  }
  
  return [];
}

// Discover schema from query results
function discoverSchemaFromResults(rows: any[]): any[] {
  if (rows.length === 0) return [];
  
  const firstRow = rows[0];
  const columns = Object.keys(firstRow).map((name) => {
    const sampleValues = rows.slice(0, 100).map((row) => row[name]);
    const nonNullValues = sampleValues.filter((v) => v !== null && v !== undefined);
    
    // Detect type
    let type = "string";
    if (nonNullValues.every((v) => typeof v === "number")) {
      type = "number";
    } else if (nonNullValues.every((v) => v instanceof Date || !isNaN(Date.parse(v)))) {
      type = "date";
    } else if (nonNullValues.every((v) => typeof v === "boolean")) {
      type = "boolean";
    }
    
    // Calculate statistics
    const nullCount = sampleValues.filter((v) => v === null || v === undefined).length;
    const nullPercentage = (nullCount / sampleValues.length) * 100;
    const uniqueValues = new Set(nonNullValues);
    const uniquePercentage = (uniqueValues.size / nonNullValues.length) * 100;
    
    // Calculate range for numeric columns
    let range;
    if (type === "number" && nonNullValues.length > 0) {
      const numericValues = nonNullValues.map(Number);
      range = {
        min: Math.min(...numericValues),
        max: Math.max(...numericValues),
      };
    }
    
    return {
      name,
      type,
      nullable: nullPercentage > 0,
      unique: uniquePercentage > 80,
      nullPercentage,
      range,
    };
  });
  
  return columns;
}

export function registerSQLRoutes(app: Express) {
  // Test SQL connection
  app.post("/api/sql/test", async (req, res) => {
    try {
      const config = SQLConnectionSchema.parse(req.body);
      
      // In production, implement actual connection testing
      // For now, simulate a successful connection test
      const connectionId = generateConnectionId(config);
      
      // Simulate connection delay
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      // Store connection info (in production, use proper connection pooling)
      activeConnections.set(connectionId, {
        config,
        connectedAt: new Date(),
      });
      
      res.json({
        success: true,
        message: `Successfully connected to ${config.type} database at ${config.host}`,
        connectionId,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to connect to database",
      });
    }
  });

  // Connect to SQL database
  app.post("/api/sql/connect", async (req, res) => {
    try {
      const config = SQLConnectionSchema.parse(req.body);
      const connectionId = generateConnectionId(config);
      
      // Simulate connection
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      activeConnections.set(connectionId, {
        config,
        connectedAt: new Date(),
      });
      
      res.json({
        success: true,
        connectionId,
        message: "Connection established successfully",
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to connect to database",
      });
    }
  });

  // Execute SQL query
  app.post("/api/sql/query", async (req, res) => {
    try {
      const { connectionId, query, config } = req.body;
      
      let connectionConfig: SQLConnectionConfig;
      
      if (connectionId && activeConnections.has(connectionId)) {
        connectionConfig = activeConnections.get(connectionId).config;
      } else if (config) {
        connectionConfig = SQLConnectionSchema.parse(config);
      } else {
        return res.status(400).json({
          success: false,
          message: "No connection ID or config provided",
        });
      }
      
      if (!query) {
        return res.status(400).json({
          success: false,
          message: "No query provided",
        });
      }
      
      // Simulate query execution
      await new Promise((resolve) => setTimeout(resolve, 800));
      
      const rows = simulateQuery(connectionConfig, query);
      const columns = discoverSchemaFromResults(rows);
      
      res.json({
        success: true,
        data: {
          columns,
          rows,
          metadata: {
            source: `${connectionConfig.type}://${connectionConfig.host}/${connectionConfig.database}`,
            sourceType: "sql",
            totalRows: rows.length,
            loadedAt: new Date().toISOString(),
            query,
          },
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to execute query",
      });
    }
  });

  // Disconnect from SQL database
  app.post("/api/sql/disconnect", async (req, res) => {
    try {
      const { connectionId } = req.body;
      
      if (activeConnections.has(connectionId)) {
        activeConnections.delete(connectionId);
        res.json({
          success: true,
          message: "Disconnected successfully",
        });
      } else {
        res.status(404).json({
          success: false,
          message: "Connection not found",
        });
      }
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to disconnect",
      });
    }
  });
}
