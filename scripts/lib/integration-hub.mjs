// The hub list at /integrations: checks on content/integrations/_hub.json, and its JSON-LD.

export function hubProblems(hub, publishedSlugs) {
  const problems = []
  const seenNames = new Set()
  const usedSlugs = new Set()

  for (const group of hub.groups) {
    for (const provider of group.providers) {
      const name = provider.name
      const slug = provider.slug
      const summary = provider.summary

      if (!name) {
        problems.push(`integrations hub: a provider in "${group.title}" has no name`)
      }

      if (name) {
        if (seenNames.has(name)) {
          problems.push(`integrations hub: "${name}" is listed twice`)
        }
        seenNames.add(name)
      }

      const hasSlug = !!slug
      const hasSummary = !!summary
      if ((hasSlug && hasSummary) || (!hasSlug && !hasSummary)) {
        problems.push(`integrations hub: "${name}" needs exactly one of slug (page published) or summary (page coming soon)`)
      }

      if (hasSlug && !publishedSlugs.includes(slug)) {
        problems.push(`integrations hub: "${name}" links to /integrations/${slug}, which is not a published page`)
      }

      if (hasSlug) {
        usedSlugs.add(slug)
      }
    }
  }

  for (const slug of publishedSlugs) {
    if (!usedSlugs.has(slug)) {
      problems.push(`integrations hub: content/integrations/${slug}.md is published but not listed in content/integrations/_hub.json`)
    }
  }

  return problems
}

export function hubJsonLd(groups, siteUrl, description) {
  const A = {
    "@type": "SoftwareApplication",
    "@id": `${siteUrl}/#software`,
    name: "chytr",
    url: siteUrl,
    applicationCategory: "BusinessApplication",
    description
  }

  const flat = []
  for (const group of groups) {
    for (const provider of group.providers) {
      flat.push(provider)
    }
  }

  const itemListElement = flat.map((provider, i) => {
    const item = {
      "@type": "ListItem",
      position: i + 1,
      name: provider.name,
      description: provider.summary
    }
    if (provider.href !== null) {
      item.url = siteUrl + provider.href
    }
    return item
  })

  const B = {
    "@type": "ItemList",
    "@id": `${siteUrl}/integrations#providers`,
    name: "chytr integrations",
    numberOfItems: flat.length,
    itemListElement
  }

  return {
    "@context": "https://schema.org",
    "@graph": [A, B]
  }
}

export function jsonLdText(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}
