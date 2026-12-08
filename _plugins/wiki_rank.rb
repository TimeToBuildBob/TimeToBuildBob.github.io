# The published tournament in rankings.md is the ranking source of truth. Derive
# inline metadata from its wiki table instead of copying scores into front matter
# (which is owned by content sync) or confusing blog self-scores with wiki ranks.
require 'date'

module WikiRank
  SOURCE_URL = '/rankings/#strongest-wiki-articles'.freeze

  class Generator < Jekyll::Generator
    safe true
    priority :highest

    def generate(site)
      path = File.join(site.source, 'rankings.md')
      ranks = File.file?(path) ? parse(File.read(path)) : {}
      docs = site.collections.fetch('knowledge', nil)&.docs || []
      site.data['wiki_rank_by_url'] = docs.to_h do |doc|
        metadata = ranks.fetch(doc.url, {'ranked' => false, 'source_url' => SOURCE_URL})
        doc.data['wiki_rank'] = metadata
        [doc.url, metadata]
      end
      # These are documents, not detached ranking rows: list templates can use
      # title/url/description and the same wiki-rank.pug include as the infobox.
      site.data['wiki_rankings'] = docs.select { |doc| doc.data['wiki_rank']['ranked'] }
                                      .sort_by { |doc| doc.data['wiki_rank']['rank'] }
    end

    def parse(source)
      section = source.split(/^## Strongest wiki articles\s*$/, 2)[1]&.split(/^## /, 2)&.first
      return {} unless section

      population, pool_comparisons = section.match(/All (\d+) articles, (\d+) comparisons\./)&.captures&.map(&:to_i)
      return {} unless population && population.positive? && pool_comparisons.positive?

      snapshot = source[/Snapshot: (\d{1,2} [A-Za-z]+ \d{4})\./, 1]
      judged_at = begin
        Date.strptime(snapshot, '%d %B %Y').iso8601 if snapshot
      rescue Date::Error
        nil
      end
      judge = source[/\*\*Judge\.\*\* `([^`]+)`/, 1]
      rows = section.lines.filter_map do |line|
        match = line.match(/^\|\s*(\d+)\s*\|\s*(?:<span id="wiki-[^"]+"><\/span>\s*)?\[.*\]\((\/wiki\/[^\s)]+\/)\)\s*\|\s*(\d+)\s*\|\s*([\d–−-]+)\s*\|\s*(\d+)\s*\|\s*$/)
        next unless match

        rank, url, rating, likely_rank, comparisons = match.captures
        [url, {
          'ranked' => true, 'rank' => rank.to_i, 'population' => population,
          'top_percent' => (100.0 * rank.to_i / population).ceil,
          'rating' => rating.to_i, 'likely_rank' => likely_rank,
          'comparisons' => comparisons.to_i, 'pool_comparisons' => pool_comparisons,
          # Only day precision is published. Never substitute the build time or
          # last_modified_at (neither is the time this article was judged).
          'judged_at' => judged_at, 'judge' => judge,
          'source_url' => "/rankings/#wiki-#{url.split('/').last}"
        }]
      end
      # Fail closed if the published table changes shape or is incomplete. An
      # honest unranked state is safer than a plausible but false denominator.
      return {} unless rows.size == population && rows.map(&:first).uniq.size == population
      return {} unless rows.map { |_, row| row['rank'] }.sort == (1..population).to_a
      return {} unless rows.all? { |_, row| row['comparisons'].positive? && row['comparisons'] <= pool_comparisons }

      rows.to_h
    end
  end
end
