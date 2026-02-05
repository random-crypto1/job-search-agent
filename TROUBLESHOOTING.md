# Troubleshooting Network Access

## Issue: Can't access from phone (404 or connection refused)

### Check 1: Is Vite running?

When you run `npm run dev`, you should see output like:
```
VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.1.137:5173/
```

If you don't see the "Network" line, Vite might not be binding to the network interface.

### Check 2: Verify Vite is accessible

On your computer, try accessing:
- `http://localhost:5173` (should work)
- `http://192.168.1.137:5173` (should also work from your computer)

If the IP address doesn't work from your computer, it won't work from your phone either.

### Check 3: Firewall

**macOS:**
1. System Settings → Network → Firewall
2. Click "Options"
3. Make sure Node.js/Vite is allowed

**Windows:**
1. Windows Defender Firewall → Allow an app
2. Find Node.js and make sure it's checked for Private networks

### Check 4: Use Production Mode (Recommended for network access)

If Vite dev server is causing issues, use production mode:

```bash
# Build the frontend
npm run build

# Start the server (serves both API and frontend)
npm start
```

Then access from your phone: `http://YOUR_IP:3001`

### Check 5: Verify IP Address

Make sure you're using the correct IP address. Find it with:

**macOS/Linux:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

**Windows:**
```bash
ipconfig
```

Look for IPv4 address under your active network adapter (usually Wi-Fi or Ethernet).

### Check 6: Same Network

Make sure both devices are on the same Wi-Fi network. They should both show the same network name in their Wi-Fi settings.

## Quick Fix: Use Production Mode

The easiest solution for network access is to use production mode:

```bash
npm run build
npm start
```

Then access `http://YOUR_IP:3001` from any device on your network.
