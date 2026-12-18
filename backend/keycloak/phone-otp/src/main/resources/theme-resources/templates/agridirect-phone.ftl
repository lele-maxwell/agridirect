<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=true; section>
  <#if section = "header">
    ${msg("agridirectPhoneTitle")}
  <#elseif section = "form">
    <form id="kc-phone-form" action="${url.loginAction}" method="post">
      <label for="phone">${msg("agridirectPhoneLabel")}</label>
      <input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+237" value="${phone!""}" autofocus required />
      <button type="submit" name="channel" value="sms">${msg("agridirectSendBySms")}</button>
      <button type="button" class="secondary" disabled aria-disabled="true">${msg("agridirectSendByWhatsapp")} · ${msg("agridirectComingSoon")}</button>
    </form>
  </#if>
</@layout.registrationLayout>
