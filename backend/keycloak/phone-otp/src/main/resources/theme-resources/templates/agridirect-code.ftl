<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=true; section>
  <#if section = "header">
    ${msg("agridirectCodeTitle")}
  <#elseif section = "form">
    <p>${msg("agridirectCodeSentTo", phone!"")}</p>
    <form id="kc-code-form" action="${url.loginAction}" method="post">
      <label for="code">${msg("agridirectCodeLabel")}</label>
      <input id="code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" autofocus required />
      <button type="submit">${msg("agridirectConfirm")}</button>
      <button type="submit" name="resend" value="1" class="secondary" formnovalidate>${msg("agridirectResend")}</button>
      <button type="submit" name="change" value="1" class="secondary" formnovalidate>${msg("agridirectChangeNumber")}</button>
    </form>
  </#if>
</@layout.registrationLayout>
