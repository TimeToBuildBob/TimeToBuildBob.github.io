require 'minitest/autorun'
require 'ostruct'
require 'tmpdir'

module Jekyll
  class Generator
    def self.safe(*) = nil
    def self.priority(*) = nil
  end
end
require_relative '../_plugins/wiki_rank'

class WikiRankTest < Minitest::Test
  ROOT = File.expand_path('..', __dir__)

  def doc(slug, quality = 10)
    OpenStruct.new(url: "/wiki/#{slug}/", data: {'title' => slug, 'quality' => quality})
  end

  def generate(source, docs)
    Dir.mktmpdir do |dir|
      File.write(File.join(dir, 'rankings.md'), source) if source
      site = OpenStruct.new(source: dir, data: {}, collections: {'knowledge' => OpenStruct.new(docs: docs)})
      WikiRank::Generator.new.generate(site)
      return site
    end
  end

  def published_source
    File.read(File.join(ROOT, 'rankings.md'))
  end

  def test_published_rank_has_actual_population_percent_date_and_games
    article = doc('merge-flow-and-review-gates', 1)
    site = generate(published_source, [article])
    rank = article.data.fetch('wiki_rank')
    assert rank['ranked']
    assert_equal 1, rank['rank']
    assert_equal 15, rank['population'], 'Denominator is judged pool, not documents currently on site'
    assert_equal 7, rank['top_percent'], 'Top percent is rank/population rounded up, not an inverted percentile'
    assert_equal 7, rank['comparisons']
    assert_equal 64, rank['pool_comparisons']
    assert_equal '2026-12-03', rank['judged_at']
    assert_equal 'anthropic/claude-haiku-5.5', rank['judge']
    assert_equal 1282, rank['rating']
    assert_equal '1–3', rank['likely_rank']
    assert_equal '/rankings/#wiki-merge-flow-and-review-gates', rank['source_url']
    assert_equal rank, site.data.fetch('wiki_rank_by_url').fetch(article.url)
  end

  def test_order_and_independence_from_editorial_quality_or_collection_order
    low = doc('gptme-architecture', 10)
    high = doc('merge-flow-and-review-gates', 1)
    middle = doc('cascade-work-selection', 10)
    site = generate(published_source, [low, middle, high])
    assert_equal [high, middle, low], site.data.fetch('wiki_rankings')
    assert_equal 100, low.data['wiki_rank']['top_percent']
    assert_equal 27, middle.data['wiki_rank']['top_percent']
    assert_equal 10, low.data['wiki_rank']['comparisons']
  end

  def test_missing_article_is_unranked_without_invented_metrics
    article = doc('new-wiki-article', 10)
    site = generate(published_source, [article])
    rank = article.data.fetch('wiki_rank')
    refute rank['ranked']
    %w[rank population top_percent comparisons judged_at rating].each { |key| assert_nil rank[key], key }
    assert_empty site.data.fetch('wiki_rankings')
  end

  def test_missing_source_and_missing_collection_are_safe
    article = doc('merge-flow-and-review-gates')
    refute generate(nil, [article]).data['wiki_rank_by_url'][article.url]['ranked']
    site = OpenStruct.new(source: '/nonexistent', data: {}, collections: {})
    WikiRank::Generator.new.generate(site)
    assert_empty site.data.fetch('wiki_rankings')
  end

  def test_incomplete_or_duplicate_table_does_not_publish_false_population
    article = doc('merge-flow-and-review-gates')
    incomplete = published_source.lines.reject { |line| line.start_with?('| 15 | ') }.join
    refute generate(incomplete, [article]).data['wiki_rank_by_url'][article.url]['ranked']
    duplicate = published_source.sub('| 2 | ', '| 1 | ')
    refute generate(duplicate, [article]).data['wiki_rank_by_url'][article.url]['ranked']
  end

  def test_date_is_snapshot_date_not_build_or_article_edit_date
    article = doc('merge-flow-and-review-gates')
    article.data['last_modified_at'] = '2099-01-01'
    source = published_source.sub('Snapshot: 3 December 2026.', 'Snapshot unavailable.')
    rank = generate(source, [article]).data['wiki_rank_by_url'][article.url]
    assert rank['ranked']
    assert_nil rank['judged_at']
    assert_equal 7, rank['comparisons']
  end
end
