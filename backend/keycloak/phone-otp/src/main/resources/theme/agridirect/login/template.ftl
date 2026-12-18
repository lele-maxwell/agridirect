<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<!DOCTYPE html>
<html lang="${(locale.currentLanguageTag)!'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>AgriDirect</title>
  <#if properties.styles?has_content>
    <#list properties.styles?split(' ') as style>
      <link href="${url.resourcesPath}/${style}" rel="stylesheet" />
    </#list>
  </#if>
</head>
<body>
  <main class="ad-page">
    <header class="ad-brand">
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19l7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span>AgriDirect</span>
      <#if realm.internationalizationEnabled && locale.supported?size gt 1>
        <nav class="ad-lang" aria-label="Language">
          <#list locale.supported as l>
            <a href="${l.url}" <#if l.languageTag == locale.currentLanguageTag>aria-current="true"</#if>>${l.languageTag?upper_case}</a>
          </#list>
        </nav>
      </#if>
    </header>
    <section class="ad-card">
      <h1><#nested "header"></h1>
      <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
        <p class="ad-message ad-${message.type}" role="alert">${kcSanitize(message.summary)?no_esc}</p>
      </#if>
      <#nested "form">
      <#if displayInfo>
        <div class="ad-info"><#nested "info"></div>
      </#if>
    </section>
  </main>
</body>
</html>
</#macro>
