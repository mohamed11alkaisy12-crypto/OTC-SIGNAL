
exports.handler = async (event) => {
  const API_KEY = process.env.OTCHARTS_API_KEY;

  if (!API_KEY) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "API key is not configured" })
    };
  }

  const allowedSymbols = [
    "EURUSD_otc",
    "GBPUSD_otc",
    "USDJPY_otc",
    "AUDUSD_otc",
    "BTCUSD_otc"
  ];

  const params = event.queryStringParameters || {};
  const symbol = params.symbol || "EURUSD_otc";
  const timeframe = params.tf || "60";

  if (!allowedSymbols.includes(symbol)) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Unsupported symbol" })
    };
  }

  try {
    const response = await fetch(
      `https://otcharts.com/v1/candles?venue=otc&symbol=${encodeURIComponent(symbol)}&tf=${encodeURIComponent(timeframe)}&limit=100`,
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`
        }
      }
    );

    const data = await response.json();

    return {
      statusCode: response.ok ? 200 : response.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify(data)
    };
  } catch (error) {
    return {
      statusCode: 502,
      body: JSON.stringify({ error: "Could not reach OTCharts" })
    };
  }
};

