// Talks to the secure backend function "payments". No secret keys live here.
window.PAY = {
  async call(body) {
    const { data, error } = await sb.functions.invoke("payments", { body });
    if (error) {
      let m = error.message || "Payment service error";
      try { const j = await error.context.json(); if (j && j.error) m = j.error; } catch (e) {}
      throw new Error(m);
    }
    if (data && data.error) throw new Error(data.error);
    return data;
  },
  async checkout(body) {                       // starts a payment and sends the user to the gateway
    const d = await this.call({ action: "init", ...body });
    location.href = d.authorization_url;
  },
  naira(kobo) {
    return "₦" + (Number(kobo || 0) / 100).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  },
};
