import "../styles/Insights.css";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { ResponsiveContainer } from "recharts";
import DailyAnalysis from "../components/insights/DailyAnalysis";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchInsights } from "../api/insightApi";
import { errorMessage } from "../api/client";
import Sidebar from "../components/ui/Sidebar";
import { buildChartData, getColor } from "../hooks/useInsights";

// Protein, carbs, fats: the order of the pie data.
const COLORS = ["var(--color-protein)", "var(--color-carbs)", "var(--color-fat)"];

function Insights() {
  const { planId } = useParams();
  const [state, setState] = useState({ data: null, error: "" });

  const load = useCallback(() => {
    setState({ data: null, error: "" });
    fetchInsights(planId)
      .then((data) => setState({ data, error: "" }))
      .catch((err) => setState({ data: null, error: errorMessage(err, "Could not load the insights.") }));
  }, [planId]);

  useEffect(load, [load]);

  if (!state.data) {
    return (
      <>
        <Sidebar />
        <div className="page-message">
          {state.error ? (
            <>
              <p className="error-text">{state.error}</p>
              <button type="button" className="link-button" onClick={load}>
                Try again
              </button>
            </>
          ) : (
            <p>Analysing your plan. This can take up to a minute…</p>
          )}
          <p>
            <Link to="/dietplan">Back to your plans</Link>
          </p>
        </div>
      </>
    );
  }

  const { plan: planDetails, insights: insightsObject } = state.data;
  const receviedFoods = Object.fromEntries(
    ["Breakfast", "Lunch", "Dinner", "Snack"].map((meal) => [meal, planDetails.items.filter((i) => i.mealType === meal)])
  );
  const { pieData, barCaloriesData, barMacrosData } = buildChartData(receviedFoods);

  return (
    <>
      <Sidebar />
      <div className="insights-body">
        <div className="header-div">
          <div className="title">NutriAnalyzer</div>
          <div className="subtitle">Analyze your meals</div>
        </div>

        <div className="plan-details">
          <div className="plan-name">{planDetails.name}</div>
          <div className="plan-status">
            <div
              className="colordiv"
              role="img"
              aria-label={`Diet rating: ${insightsObject.dietRating}`}
              title={`Diet rating: ${insightsObject.dietRating}`}
              style={{ backgroundColor: getColor(insightsObject.dietRating) }}
            ></div>
          </div>
        </div>

        <div className="main-ai-insight">
          <div className="main-ai-insights-title">AI Diet Analysis</div>
          <div className="main-ai-insights-body">
            <div className="insight">{insightsObject.insight1}</div>
            <div className="insight">{insightsObject.insight2}</div>
            <div className="insight">{insightsObject.insight3}</div>
          </div>
        </div>

        <div className="graphs-div">
          <div className="graph-1">
            <p>Macronutrient Distribution</p>
            <div className="graph-body">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={3}
                    label={false}
                  >
                    {pieData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  flexWrap: "wrap",
                  gap: "16px",
                  marginTop: "12px",
                }}
              >
                {["Protein", "Carbohydrates", "Fats"].map((label, i) => (
                  <div
                    key={label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "clamp(0.8rem, 1vw + 0.2rem, 1rem)",
                    }}
                  >
                    <div
                      style={{
                        width: "12px",
                        height: "12px",
                        backgroundColor: COLORS[i],
                        borderRadius: "2px",
                      }}
                    />
                    <span>{label}</span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  flexWrap: "wrap",
                  gap: "16px",
                  marginTop: "20px",
                }}
              >
                {pieData.map((entry, index) => {
                  const total = pieData.reduce((acc, item) => acc + item.value, 0);
                  const percentage = total
                    ? ((entry.value / total) * 100).toFixed(0)
                    : 0;
                  const color = COLORS[index % COLORS.length];
                  return (
                    <div
                      key={entry.name}
                      style={{
                        backgroundColor: "var(--color-surface-muted)",
                        padding: "10px 12px",
                        borderRadius: "10px",
                        textAlign: "center",
                        boxShadow: "0 2px 4px var(--color-shadow)",
                        minWidth: "80px",
                        flex: "1 1 90px",
                        maxWidth: "150px",
                      }}
                    >
                      <div
                        style={{
                          fontWeight: "bold",
                          fontSize: "clamp(1rem, 1.5vw, 1.25rem)",
                          color,
                        }}
                      >
                        {entry.value.toFixed(0)}g
                      </div>
                      <div
                        style={{
                          fontSize: "clamp(0.75rem, 1vw, 0.9rem)",
                          color: "var(--color-text-secondary)",
                        }}
                      >
                        {entry.name} ({percentage}%)
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="graph-1">
            <p>Calories per Meal</p>
            <div className="graph-body">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={barCaloriesData}
                  margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="meal_type" />
                  <YAxis />
                  <RechartsTooltip />
                  <Bar dataKey="calories" fill="var(--color-calories)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="graph-1">
            <p>Meal Macronutrient Breakdown</p>
            <div className="graph-body">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={barMacrosData}
                  margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="meal_type" />
                  <YAxis />
                  <RechartsTooltip />
                  <Bar dataKey="proteins" stackId="a" fill="var(--color-protein)" />
                  <Bar dataKey="carbs" stackId="a" fill="var(--color-carbs)" />
                  <Bar dataKey="fats" stackId="a" fill="var(--color-fat)" />
                </BarChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
                {[
                  { label: "Proteins", color: "var(--color-protein)" },
                  { label: "Carbs", color: "var(--color-carbs)" },
                  { label: "Fats", color: "var(--color-fat)" },
                ].map(({ label, color }) => (
                  <div key={label} style={{ display: "flex", alignItems: "center", marginRight: 15 }}>
                    <div style={{ width: 12, height: 12, backgroundColor: color, marginRight: 6 }}></div>
                    <span style={{ fontSize: "14px" }}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="meal-level-analysis">
          <p>Detailed Meal Breakdown</p>
          <DailyAnalysis
            indFoods={receviedFoods.Breakfast}
            insight={insightsObject.breakfast}
            type="Breakfast"
          />
          <DailyAnalysis
            indFoods={receviedFoods.Lunch}
            insight={insightsObject.lunch}
            type="Lunch"
          />
          <DailyAnalysis
            indFoods={receviedFoods.Dinner}
            insight={insightsObject.dinner}
            type="Dinner"
          />
          <DailyAnalysis
            indFoods={receviedFoods.Snack}
            insight={insightsObject.snacks}
            type="Snack"
          />
        </div>

        <div className="recommendations-div">
          <div className="recommendations-title">Recommendations</div>
          <div className="recommendations-body">{insightsObject.suggestion1}</div>
          <div className="recommendations-body">{insightsObject.suggestion2}</div>
          <div className="recommendations-body">{insightsObject.suggestion3}</div>
        </div>

        <div className="nutrients-div">
          <div className="nutrient-title">Nutrients Insight</div>
          <div className="nutrient-body">
            <div className="nutrients-insight">
              {insightsObject.nutrientInsights}
            </div>
            <div className="nutrients-left">
              {[
                { label: "Proteins", key: "proteins" },
                { label: "Carbohydrates", key: "carbs" },
                { label: "Fats", key: "fats" },
                { label: "Calories", key: "calories" },
              ].map(({ label, key }, i) => (
                <div
                  key={label}
                  className="nutrient"
                  style={i === 3 ? { border: "none" } : {}}
                >
                  <div className="nutrient-title-in">{label}</div>
                  <div
                    className="nutrient-status"
                    role="img"
                    aria-label={`${label}: ${insightsObject[key]}`}
                    title={insightsObject[key]}
                    style={{ backgroundColor: getColor(insightsObject[key]) }}
                  ></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Insights;