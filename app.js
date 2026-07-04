/*
Reliability Improvement Simulator
Static JavaScript for GitHub Pages.

Model assumptions:
1. Repairable asset fleet.
2. Constant average failure rate.
3. Independent random failures.
4. Failure counts can be modelled with the Poisson distribution.
5. Reliability is probability of zero failures for one asset over the selected period.

Important:
This is a simplified educational model. Validate assumptions before using it for real decisions.
*/

const defaultActions = [
  {
    name: "Bearing failures - lubrication and alignment improvement",
    currentFailures: 9,
    reduction: 3
  },
  {
    name: "Sensor failures - upgrade sensor and sealing",
    currentFailures: 6,
    reduction: 4
  },
  {
    name: "Electrical connection failures - improve connector protection",
    currentFailures: 5,
    reduction: 2
  },
  {
    name: "Control faults - software patch and alarm logic review",
    currentFailures: 4,
    reduction: 1
  },
  {
    name: "Operator misuse - training and operating limit controls",
    currentFailures: 3,
    reduction: 1
  }
];

let actions = defaultActions.map((item) => ({ ...item }));

const $ = (id) => document.getElementById(id);

function numberValue(id) {
  const element = $(id);
  if (!element) return 0;

  const value = Number(element.value);
  return Number.isFinite(value) ? value : 0;
}

function selectedTargetMode() {
  const selected = document.querySelector('input[name="targetMode"]:checked');
  return selected ? selected.value : "simple";
}

function formatPercent(value, decimals = 2) {
  if (!Number.isFinite(value)) return "—";
  return `${(value * 100).toFixed(decimals)}%`;
}

function formatPercentPoint(value, decimals = 2) {
  if (!Number.isFinite(value)) return "—";
  return `${(value * 100).toFixed(decimals)} pp`;
}

function formatNumber(value, decimals = 2) {
  if (!Number.isFinite(value)) return "—";

  return value.toLocaleString("en-AU", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function formatInteger(value) {
  if (!Number.isFinite(value)) return "—";
  return Math.round(value).toLocaleString("en-AU");
}

function formatCurrency(value) {
  if (!Number.isFinite(value)) return "—";

  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0
  }).format(value);
}

function safeDivide(numerator, denominator) {
  if (denominator === 0) return NaN;
  return numerator / denominator;
}

/*
Poisson cumulative distribution:
P(X <= k) where X follows Poisson(mu).

The iterative approach avoids large factorials:
P(0) = e^-mu
P(k) = P(k-1) * mu / k
*/
function poissonCdf(k, mu) {
  if (k < 0 || mu < 0 || !Number.isFinite(k) || !Number.isFinite(mu)) {
    return NaN;
  }

  const limit = Math.floor(k);

  if (mu === 0) return 1;

  let probability = Math.exp(-mu);
  let cumulative = probability;

  for (let i = 1; i <= limit; i++) {
    probability = probability * mu / i;
    cumulative += probability;
  }

  return Math.min(Math.max(cumulative, 0), 1);
}

/*
Find the largest expected failure value mu such that:
P(X <= targetMaxFailures) >= confidence.

A larger mu means more expected failures and therefore lower reliability.
For confidence mode, the target expected failures must usually be lower than
the target maximum failures.
*/
function findMuForConfidence(targetMaxFailures, confidence) {
  const k = Math.floor(targetMaxFailures);

  if (k < 0) return 0;

  if (k === 0) {
    // P(0 failures) = e^-mu >= confidence
    return -Math.log(confidence);
  }

  let low = 0;
  let high = Math.max(1, k);

  // Expand high until the CDF falls below confidence.
  while (poissonCdf(k, high) >= confidence && high < 1000000) {
    high *= 2;
  }

  // Binary search.
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    const cdf = poissonCdf(k, mid);

    if (cdf >= confidence) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return low;
}

function calculateResults() {
  const assetCount = Math.max(numberValue("assetCount"), 1);
  const periodYears = Math.max(numberValue("periodYears"), 0.000001);
  const currentFailures = Math.max(numberValue("currentFailures"), 0);
  const targetMaxFailures = Math.max(numberValue("targetFailures"), 0);
  const mode = selectedTargetMode();

  const confidenceElement = $("confidenceLevel");
  const confidence = confidenceElement ? Number(confidenceElement.value) : 0.95;

  const repairCost = Math.max(numberValue("repairCost"), 0);
  const outageHours = Math.max(numberValue("outageHours"), 0);
  const outageCostPerHour = Math.max(numberValue("outageCostPerHour"), 0);
  const otherCost = Math.max(numberValue("otherCost"), 0);
  const improvementCost = Math.max(numberValue("improvementCost"), 0);

  let targetExpectedFailures = targetMaxFailures;

  if (mode === "confidence") {
    targetExpectedFailures = findMuForConfidence(targetMaxFailures, confidence);
  }

  const currentFailureRate = currentFailures / (assetCount * periodYears);
  const targetFailureRate = targetExpectedFailures / (assetCount * periodYears);

  const currentReliability = Math.exp(-currentFailures / assetCount);
  const targetReliability = Math.exp(-targetExpectedFailures / assetCount);
  const reliabilityImprovement = targetReliability - currentReliability;

  const failureRateReduction = safeDivide(
    currentFailureRate - targetFailureRate,
    currentFailureRate
  );

  const avoidedFailures = Math.max(currentFailures - targetExpectedFailures, 0);

  const outageCostPerFailure = outageHours * outageCostPerHour;
  const consequencePerFailure = repairCost + outageCostPerFailure + otherCost;
  const avoidedBenefit = avoidedFailures * consequencePerFailure;
  const netBenefit = avoidedBenefit - improvementCost;
  const roi = safeDivide(netBenefit, improvementCost);
  const benefitCostRatio = safeDivide(avoidedBenefit, improvementCost);

  const annualAvoidedBenefit = safeDivide(avoidedBenefit, periodYears);
  const paybackYears = safeDivide(improvementCost, annualAvoidedBenefit);

  const probabilityMeetingLimit = poissonCdf(targetMaxFailures, targetExpectedFailures);
  const currentProbabilityMeetingLimit = poissonCdf(targetMaxFailures, currentFailures);

  const requiredReduction = Math.max(currentFailures - targetExpectedFailures, 0);

  const plannedReduction = actions.reduce((sum, action) => {
    return sum + Math.max(Number(action.reduction) || 0, 0);
  }, 0);

  const plannedCurrentFailures = actions.reduce((sum, action) => {
    return sum + Math.max(Number(action.currentFailures) || 0, 0);
  }, 0);

  return {
    assetCount,
    periodYears,
    currentFailures,
    targetMaxFailures,
    targetExpectedFailures,
    mode,
    confidence,
    currentFailureRate,
    targetFailureRate,
    currentReliability,
    targetReliability,
    reliabilityImprovement,
    failureRateReduction,
    avoidedFailures,
    consequencePerFailure,
    avoidedBenefit,
    netBenefit,
    roi,
    benefitCostRatio,
    paybackYears,
    probabilityMeetingLimit,
    currentProbabilityMeetingLimit,
    requiredReduction,
    plannedReduction,
    plannedCurrentFailures,
    improvementCost
  };
}

function updateResults() {
  const r = calculateResults();

  const modeBadge = $("modeBadge");
  if (modeBadge) {
    modeBadge.textContent =
      r.mode === "confidence" ? "Confidence target" : "Average target";
  }

  const confidenceField = $("confidenceField");
  if (confidenceField) {
    confidenceField.style.display =
      r.mode === "confidence" ? "block" : "none";
  }

  $("targetReliability").textContent = formatPercent(r.targetReliability, 2);

  if (r.mode === "confidence") {
    $("targetReliabilityText").textContent =
      `Per asset over ${formatNumber(r.periodYears, 1)} years, with ${formatPercent(r.confidence, 0)} probability target`;
  } else {
    $("targetReliabilityText").textContent =
      `Per asset over ${formatNumber(r.periodYears, 1)} years`;
  }

  $("currentReliability").textContent = formatPercent(r.currentReliability, 2);
  $("reliabilityImprovement").textContent = formatPercentPoint(r.reliabilityImprovement, 2);
  $("failureReductionPercent").textContent = formatPercent(r.failureRateReduction, 1);
  $("probabilityMeetingLimit").textContent = formatPercent(r.probabilityMeetingLimit, 1);

  $("avoidedFailures").textContent = formatNumber(r.avoidedFailures, 2);
  $("avoidedBenefit").textContent = formatCurrency(r.avoidedBenefit);
  $("netBenefit").textContent = formatCurrency(r.netBenefit);
  $("roi").textContent = Number.isFinite(r.roi) ? formatPercent(r.roi, 1) : "—";

  $("benefitCostRatio").textContent =
    Number.isFinite(r.benefitCostRatio) ? `${formatNumber(r.benefitCostRatio, 2)}x` : "—";

  $("paybackPeriod").textContent =
    Number.isFinite(r.paybackYears) ? `${formatNumber(r.paybackYears, 2)} years` : "—";

  updateBenefitCostGraphic(r);
  updateActionPlan(r);
}

function updateBenefitCostGraphic(r) {
  const benefit = Math.max(r.avoidedBenefit, 0);
  const cost = Math.max(r.improvementCost, 0);
  const netBenefit = benefit - cost;

  const maxValue = Math.max(benefit, cost, 1);

  const benefitWidth = (benefit / maxValue) * 100;
  const costWidth = (cost / maxValue) * 100;

  const benefitCostRatio =
    cost > 0 ? benefit / cost : benefit > 0 ? Infinity : NaN;

  const benefitBar = $("benefitBar");
  const costBar = $("costBar");
  const benefitBarValue = $("benefitBarValue");
  const costBarValue = $("costBarValue");
  const status = $("benefitCostStatus");
  const netResultBox = $("netResultBox");
  const netResultValue = $("netResultValue");

  if (
    !benefitBar ||
    !costBar ||
    !benefitBarValue ||
    !costBarValue ||
    !status ||
    !netResultBox ||
    !netResultValue
  ) {
    return;
  }

  benefitBar.style.width = `${benefitWidth}%`;
  costBar.style.width = `${costWidth}%`;

  benefitBarValue.textContent = formatCurrency(benefit);
  costBarValue.textContent = formatCurrency(cost);
  netResultValue.textContent = formatCurrency(netBenefit);

  status.classList.remove("good", "warn", "bad");
  netResultBox.classList.remove("good", "warn", "bad");

  if (cost === 0 && benefit > 0) {
    status.textContent =
      "Strong business case: benefit exists and no improvement cost has been entered.";
    status.classList.add("good");
    netResultBox.classList.add("good");
    return;
  }

  if (!Number.isFinite(benefitCostRatio)) {
    status.textContent =
      "Enter benefit and cost assumptions to assess the business case.";
    status.classList.add("warn");
    netResultBox.classList.add("warn");
    return;
  }

  if (benefitCostRatio > 1) {
    status.textContent =
      `Financially justified: avoided benefit is greater than cost. Benefit-cost ratio = ${formatNumber(benefitCostRatio, 2)}x.`;
    status.classList.add("good");
    netResultBox.classList.add("good");
  } else if (benefitCostRatio === 1) {
    status.textContent =
      "Break-even: avoided benefit equals the improvement cost. Benefit-cost ratio = 1.00x.";
    status.classList.add("warn");
    netResultBox.classList.add("warn");
  } else {
    status.textContent =
      `Not financially justified on current assumptions: benefit is lower than cost. Benefit-cost ratio = ${formatNumber(benefitCostRatio, 2)}x.`;
    status.classList.add("bad");
    netResultBox.classList.add("bad");
  }
}

function updateActionPlan(r) {
  const required = r.requiredReduction;
  const planned = r.plannedReduction;
  const message = $("actionPlanMessage");

  let progress = 0;

  if (required > 0) {
    progress = Math.min((planned / required) * 100, 100);
  } else {
    progress = 100;
  }

  $("progressFill").style.width = `${progress}%`;

  $("progressText").textContent =
    required > 0
      ? `${formatNumber(planned, 1)} / ${formatNumber(required, 1)}`
      : "No reduction required";

  message.classList.remove("good", "warn", "bad");

  if (required <= 0) {
    message.textContent =
      "Current failures are already at or below the selected target. Confirm whether the target is ambitious enough.";
    message.classList.add("good");
    return;
  }

  if (planned >= required) {
    message.textContent =
      `The planned actions are sufficient on paper. They reduce about ${formatNumber(planned, 1)} failures against a required reduction of ${formatNumber(required, 1)}. Validate whether the expected reductions are realistic.`;
    message.classList.add("good");
  } else if (planned > 0) {
    message.textContent =
      `The planned actions are not yet sufficient. They reduce about ${formatNumber(planned, 1)} failures, but the required reduction is ${formatNumber(required, 1)}. Add stronger actions or reduce dominant failure modes further.`;
    message.classList.add("warn");
  } else {
    message.textContent =
      `No planned failure reduction has been entered. To meet the target, the improvement plan needs to remove about ${formatNumber(required, 1)} failures over the selected period.`;
    message.classList.add("bad");
  }
}

function renderActions() {
  const tbody = $("actionsBody");
  if (!tbody) return;

  tbody.innerHTML = "";

  actions.forEach((action, index) => {
    const row = document.createElement("tr");

    /*
    These data-label attributes are important for mobile display.
    The CSS uses td::before { content: attr(data-label); }
    so the table becomes stacked cards on small screens.
    */
    row.innerHTML = `
      <td data-label="Failure mode / action">
        <input
          class="action-name"
          type="text"
          value="${escapeHtml(action.name)}"
          data-index="${index}"
          data-field="name"
          aria-label="Failure mode or action name"
        />
      </td>

      <td data-label="Current failures">
        <input
          type="number"
          min="0"
          step="1"
          value="${action.currentFailures}"
          data-index="${index}"
          data-field="currentFailures"
          aria-label="Current failures"
        />
      </td>

      <td data-label="Expected reduction">
        <input
          type="number"
          min="0"
          step="1"
          value="${action.reduction}"
          data-index="${index}"
          data-field="reduction"
          aria-label="Expected reduction"
        />
      </td>

      <td data-label="">
        <button
          type="button"
          class="delete-btn"
          data-index="${index}"
          aria-label="Delete action"
        >
          ×
        </button>
      </td>
    `;

    tbody.appendChild(row);
  });

  tbody.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", (event) => {
      const index = Number(event.target.dataset.index);
      const field = event.target.dataset.field;

      if (field === "name") {
        actions[index][field] = event.target.value;
      } else {
        actions[index][field] = Number(event.target.value) || 0;
      }

      updateResults();
    });
  });

  tbody.querySelectorAll(".delete-btn").forEach((button) => {
    button.addEventListener("click", (event) => {
      const index = Number(event.target.dataset.index);
      actions.splice(index, 1);
      renderActions();
      updateResults();
    });
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function addAction() {
  actions.push({
    name: "New reliability improvement action",
    currentFailures: 0,
    reduction: 0
  });

  renderActions();
  updateResults();
}

function resetActions() {
  actions = defaultActions.map((item) => ({ ...item }));
  renderActions();
  updateResults();
}

function copySummary() {
  const r = calculateResults();

  const summary = [
    "Reliability Improvement Simulator Summary",
    "",
    `Assets: ${formatInteger(r.assetCount)}`,
    `Analysis period: ${formatNumber(r.periodYears, 1)} years`,
    `Current failures: ${formatNumber(r.currentFailures, 2)}`,
    `Target maximum failures: ${formatNumber(r.targetMaxFailures, 2)}`,
    `Target mode: ${r.mode === "confidence" ? `Confidence-based (${formatPercent(r.confidence, 0)})` : "Simple average"}`,
    `Target expected failures used in calculation: ${formatNumber(r.targetExpectedFailures, 2)}`,
    "",
    `Current failure rate: ${formatNumber(r.currentFailureRate, 6)} failures per asset per year`,
    `Target failure rate: ${formatNumber(r.targetFailureRate, 6)} failures per asset per year`,
    `Failure-rate reduction required: ${formatPercent(r.failureRateReduction, 1)}`,
    "",
    `Current reliability: ${formatPercent(r.currentReliability, 2)}`,
    `Target reliability: ${formatPercent(r.targetReliability, 2)}`,
    `Reliability improvement: ${formatPercentPoint(r.reliabilityImprovement, 2)}`,
    `Probability of staying at or below target maximum: ${formatPercent(r.probabilityMeetingLimit, 1)}`,
    "",
    `Consequence per failure: ${formatCurrency(r.consequencePerFailure)}`,
    `Avoided failures: ${formatNumber(r.avoidedFailures, 2)}`,
    `Avoided failure benefit: ${formatCurrency(r.avoidedBenefit)}`,
    `Improvement program cost: ${formatCurrency(r.improvementCost)}`,
    `Net benefit: ${formatCurrency(r.netBenefit)}`,
    `ROI: ${Number.isFinite(r.roi) ? formatPercent(r.roi, 1) : "—"}`,
    `Benefit-cost ratio: ${Number.isFinite(r.benefitCostRatio) ? `${formatNumber(r.benefitCostRatio, 2)}x` : "—"}`,
    `Payback period: ${Number.isFinite(r.paybackYears) ? `${formatNumber(r.paybackYears, 2)} years` : "—"}`,
    "",
    "Note: This is a simplified model assuming independent random failures and a constant average failure rate."
  ].join("\n");

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(summary)
      .then(() => {
        const button = $("copySummaryBtn");
        const original = button.textContent;
        button.textContent = "Copied";

        setTimeout(() => {
          button.textContent = original;
        }, 1300);
      })
      .catch(() => {
        alert(summary);
      });
  } else {
    alert(summary);
  }
}

function attachEvents() {
  const inputIds = [
    "assetCount",
    "periodYears",
    "currentFailures",
    "targetFailures",
    "confidenceLevel",
    "repairCost",
    "outageHours",
    "outageCostPerHour",
    "otherCost",
    "improvementCost"
  ];

  inputIds.forEach((id) => {
    const element = $(id);
    if (!element) return;

    element.addEventListener("input", updateResults);
    element.addEventListener("change", updateResults);
  });

  document.querySelectorAll('input[name="targetMode"]').forEach((radio) => {
    radio.addEventListener("change", updateResults);
  });

  const calculateBtn = $("calculateBtn");
  if (calculateBtn) {
    calculateBtn.addEventListener("click", updateResults);
  }

  const copySummaryBtn = $("copySummaryBtn");
  if (copySummaryBtn) {
    copySummaryBtn.addEventListener("click", copySummary);
  }

  const addActionBtn = $("addActionBtn");
  if (addActionBtn) {
    addActionBtn.addEventListener("click", addAction);
  }

  const resetActionsBtn = $("resetActionsBtn");
  if (resetActionsBtn) {
    resetActionsBtn.addEventListener("click", resetActions);
  }
}

renderActions();
attachEvents();
updateResults();
