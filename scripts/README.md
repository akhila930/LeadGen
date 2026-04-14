# Database Schema Extractor

This script extracts comprehensive database schema information from your Supabase database, including tables, constraints, relationships, foreign keys, primary keys, enums, indexes, RLS policies, and sample data.

## Features

- ✅ **Complete Schema Extraction**: Tables, columns, data types
- ✅ **Relationships**: Primary keys, foreign keys, constraints
- ✅ **Security**: Row Level Security (RLS) policies
- ✅ **Functions**: Database functions and triggers
- ✅ **Enums**: Custom enum types
- ✅ **Sample Data**: Representative data from each table
- ✅ **Documentation**: Auto-generated markdown documentation
- ✅ **Export Formats**: JSON and Markdown outputs

## Usage

### Prerequisites

Make sure your environment variables are set in `.env.local`:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### Run the Script

```bash
# Using npm script
npm run db:schema-extract

# Or directly with node
node scripts/db-schema-extractor.js
```

## Output Files

The script generates two files:

1. **`database-schema-export.json`** - Complete schema data in JSON format
2. **`DATABASE_SCHEMA.md`** - Human-readable documentation with diagrams

## Schema Information Extracted

### Tables & Columns
- Table names and types
- Column definitions with data types
- Nullable constraints
- Default values
- Character limits and numeric precision

### Relationships
- Primary key constraints
- Foreign key relationships
- Referential integrity rules
- Junction table mappings

### Security
- Row Level Security (RLS) policies
- Policy types (SELECT, INSERT, UPDATE, DELETE)
- Access control rules

### Functions
- Database functions and their signatures
- Return types and parameters
- Trigger functions
- Custom business logic functions

### Data
- Sample records from each table (configurable limit)
- Representative data for testing and documentation

## Example Output Structure

```json
{
  "metadata": {
    "extractedAt": "2024-01-15T10:30:00.000Z",
    "supabaseUrl": "https://your-project.supabase.co",
    "version": "1.0.0"
  },
  "tables": [...],
  "columns": [...],
  "primaryKeys": [...],
  "foreignKeys": [...],
  "enums": [...],
  "rlsPolicies": [...],
  "databaseFunctions": [...],
  "sampleData": {...}
}
```

## Customization

You can modify the script to:

- Change the sample data limit (default: 3 records per table)
- Add more detailed constraint information
- Include additional metadata
- Customize the output format

## Troubleshooting

### Common Issues

1. **Missing Environment Variables**
   ```
   ❌ Missing Supabase credentials in environment variables
   ```
   Solution: Ensure `.env.local` contains the required Supabase credentials.

2. **Permission Errors**
   ```
   ❌ Error getting tables: insufficient_privilege
   ```
   Solution: Make sure you're using the service role key, not the anon key.

3. **Connection Issues**
   ```
   ❌ Exception testing connection
   ```
   Solution: Verify your Supabase URL and check network connectivity.

## Security Notes

- The script uses the service role key for full database access
- Sample data may contain sensitive information - review before sharing
- Generated files should be treated as confidential documentation

## Contributing

To extend the script:

1. Add new extraction functions following the existing pattern
2. Update the main `extractDatabaseSchema()` function
3. Modify the markdown generation for new data types
4. Test with your specific database schema

## License

This script is part of the CRM application and follows the same license terms.
