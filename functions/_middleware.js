export async function onRequest(context) {
  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) {
    return response;
  }

  const rawCountry =
    (context.request.cf && context.request.cf.country) ||
    context.request.headers.get("CF-IPCountry") ||
    "";
  const country = rawCountry.toUpperCase();
  if (!/^[A-Z]{2}$/.test(country) || country === "XX" || country === "T1") {
    return response;
  }

  const headers = new Headers(response.headers);
  headers.append(
    "Set-Cookie",
    `parenty_country=${country}; Path=/; SameSite=Lax; Secure`
  );
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
