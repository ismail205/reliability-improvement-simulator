# Reliability Improvement Simulator

A static HTML/CSS/JavaScript simulator for asset reliability improvement planning.

## What it calculates

The simulator links:

- asset count
- current failures
- target failures
- time period
- failure rate
- reliability improvement
- Poisson confidence target
- avoided outage cost
- ROI
- benefit-cost ratio
- payback period
- planned improvement actions

## Formula summary

Expected failures:

```text
μ = N × λ × t
```

Failure rate:

```text
λ = μ / (N × t)
```

Reliability:

```text
R(t) = e^(-λt)
```

Fleet form:

```text
R = e^(-μ / N)
```

ROI:

```text
ROI = (Avoided benefit - Improvement cost) / Improvement cost
```

## How to host on GitHub Pages

1. Create a new GitHub repository named `reliability-improvement-simulator`.
2. Upload these files to the root of the repository:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `README.md`
3. Go to **Settings**.
4. Click **Pages**.
5. Under **Build and deployment**, choose:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/root`
6. Click **Save**.
7. Wait a few minutes.
8. Your simulator should be available at:

```text
https://YOUR-GITHUB-USERNAME.github.io/reliability-improvement-simulator/
```

## Disclaimer

This tool provides simplified estimates for educational and planning purposes only.
It assumes a constant average failure rate and independent random failures. Validate
all assumptions with asset-specific data before making engineering, financial or
asset-management decisions.
