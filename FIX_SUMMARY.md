# Fix Summary: Listings Only Two Loading

## Issue
More than 20 listings in the database, but only 2 were loading on the client side.

## Root Cause
In `client/src/api/services.ts`, the `listingsApi.list` function had a `forEach` loop that processes API request parameters. The original code used `return;` inside the loop when `k === 'status'`:

```typescript
} else if (k === 'status') {
  // Backend SearchListingsDto does not have a status field;
  // status filtering is only available via MyListingsQueryDto ('my listings')
  return;  // ❌ Exits ENTIRE forEach loop
}
```

Since `forEach` callbacks don't support `continue`, this `return;` terminated the **entire loop** when encountering the `status` key. The entries are processed in this order:
1. `search` 
2. `category`
3. `status` ← loop exits here
4. `lat` ← never processed
5. `lng` ← never processed
6. `radiusKm` ← never processed
7. `page` ← never processed
8. `limit` ← never processed

Result: The API request was made without pagination, spatial filtering, or page parameters, causing the backend to return a minimal default set (explaining "only two are loading").

## Fix Applied
Changed line 229 from:
```typescript
} else if (k === 'status') {
  return;
}
```
to:
```typescript
} else if (k !== 'status' && v !== undefined && v !== null && v !== '') {
```

This naturally skips the `status` entry while allowing the `forEach` loop to continue processing all remaining entries (`lat`, `lng`, `radiusKm`, `page`, `limit`).

## Branch
- **Branch**: `test/fix-listings-loading`
- **Commit**: `976a502` - "fix: listingsApi.list forEach loop - use k !== 'status' condition instead of return;"

## Verification
The fix is confirmed in the working directory at `client/src/api/services.ts` line 229:
```typescript
} else if (k !== 'status' && v !== undefined && v !== null && v !== '') {
  cleanParams[k] = v;
}
```