const STORE_ORIGIN = "https://mini-townteam.com";

module.exports = async function productImageLookup(req, res) {
  const itemCode = String(req.query.code || "").trim().toUpperCase();
  if (!/^[A-Z0-9-]{4,50}$/.test(itemCode)) {
    return res.status(400).json({ error: "Invalid item code." });
  }

  res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate=604800");

  try {
    const searchUrl = new URL("/search", STORE_ORIGIN);
    searchUrl.searchParams.set("q", itemCode);
    searchUrl.searchParams.set("type", "product");

    const searchResponse = await fetch(searchUrl, {
      headers: { Accept: "text/html" },
    });
    if (!searchResponse.ok) {
      return res.status(502).json({ itemCode, imageUrl: "" });
    }

    const searchHtml = await searchResponse.text();
    const productPaths = [...searchHtml.matchAll(/href=["']([^"']*\/products\/[^"'?#]+)(?:\?[^"']*)?["']/gi)]
      .map((match) => new URL(match[1], STORE_ORIGIN).href)
      .filter((url, index, urls) => urls.indexOf(url) === index)
      .slice(0, 6);

    for (const productUrl of productPaths) {
      const productResponse = await fetch(productUrl, {
        headers: { Accept: "text/html" },
      });
      if (!productResponse.ok) continue;

      const productHtml = await productResponse.text();
      if (!productHtml.toUpperCase().includes(itemCode)) continue;

      const imageMatch = productHtml.match(/<meta[^>]+property=["']og:image:secure_url["'][^>]+content=["']([^"']+)/i)
        || productHtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i);
      if (!imageMatch) continue;

      const imageUrl = imageMatch[1].replaceAll("&amp;", "&").replace(/^http:\/\//i, "https://");
      if (!imageUrl.startsWith("https://mini-townteam.com/cdn/") && !imageUrl.startsWith("https://cdn.shopify.com/")) continue;

      return res.status(200).json({ itemCode, imageUrl });
    }

    return res.status(200).json({ itemCode, imageUrl: "" });
  } catch (error) {
    console.error("Official product image lookup failed:", error);
    return res.status(502).json({ itemCode, imageUrl: "" });
  }
};
