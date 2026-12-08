require 'minitest/autorun'
require 'ostruct'

module Jekyll
  class Generator
    def self.safe(*) = nil
  end
  class PageWithoutAFile
    attr_reader :data, :dir
    def initialize(_site, _source, dir, _name)
      @dir = dir
      @data = {}
    end
  end
  module Utils
    def self.slugify(value) = value.to_s.downcase.gsub(/[^a-z0-9]+/, '-').gsub(/^-|-$/, '')
  end
end
require_relative '../_plugins/topic_archives'

class TopicArchivesTest < Minitest::Test
  def doc(title, tags, quality = 8)
    OpenStruct.new(data: {'title' => title, 'tags' => tags, 'quality' => quality, 'maturity' => 'finished'}, url: "/blog/#{title}/", date: Time.utc(2026, 12, 8))
  end

  def test_lists_are_bounded_and_every_item_is_reachable
    docs = 105.times.map { |i| doc("post-#{i}", ['ruby', 'ruby']) }
    site = OpenStruct.new(posts: OpenStruct.new(docs: docs), collections: {'projects' => OpenStruct.new(docs: []), 'knowledge' => OpenStruct.new(docs: [doc('wiki', ['ruby'], 9)])}, data: {}, pages: [], source: '.')
    TopicArchives::Generator.new.generate(site)
    pages = site.pages.select { |p| p.dir.start_with?('tags/ruby') }
    assert_equal 3, pages.length
    assert_equal 106, pages.sum { |p| p.data['archive_items'].size }
    assert pages.all? { |p| p.data['archive_items'].size <= 40 }
    assert_equal 106, site.data['topic_tags'].first['count']
    quality = site.pages.select { |p| p.dir.start_with?('quality/quality/') }
    assert_equal 105, quality.sum { |p| p.data['archive_items'].size }, 'Wiki scores must stay out of blog editorial quality'
    assert_equal '/tags/ruby/page/2/', pages.first.data['next_url']
    assert_nil pages.last.data['next_url']
  end

  def test_slug_collisions_and_unknown_values_are_not_lost
    docs = [doc('a', ['C++', 'C#']), doc('b', ['日本語'])]
    docs[0].data['confidence'] = 'new-evidence'
    site = OpenStruct.new(posts: OpenStruct.new(docs: docs), collections: {}, data: {}, pages: [], source: '.')
    TopicArchives::Generator.new.generate(site)
    urls = site.data['topic_tags'].map { |t| t['url'] }
    assert_equal 3, urls.uniq.length
    assert urls.all? { |url| url.match?(%r{\A/tags/[^/]+/\z}) }
    assert site.data['topic_quality'].find { |g| g['field'] == 'confidence' }['values'].any? { |v| v['label'] == 'new-evidence' }
    assert site.pages.all? { |p| p.data['sitemap'].is_a?(Hash) }
    anchors = site.data['topic_tags'].flat_map { |tag| [tag['anchor'], tag['legacy_anchor']].compact }
    assert_equal anchors.uniq, anchors, 'Canonical and legacy anchors must be unique'
  end

  def test_literal_hash_shaped_tag_does_not_overwrite_an_archive
    collision = "c-#{Digest::SHA256.hexdigest('C++')[0, 10]}"
    values = ['C++', 'C#', collision]
    result = TopicArchives::Generator.new.paths(values)
    assert_equal 3, result.values.uniq.size
    assert_equal result, TopicArchives::Generator.new.paths(values.reverse)
  end
end
