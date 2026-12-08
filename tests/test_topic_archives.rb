require 'minitest/autorun'
require 'ostruct'

module Jekyll
  class Generator
    def self.safe(*) = nil
    def self.priority(*) = nil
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

  def test_content_previews_and_small_tag_redirects
    docs = 12.times.map { |i| doc("post-#{i}", ['medium'], i) }
    docs << doc('rare', ['rare'])
    site = OpenStruct.new(posts: OpenStruct.new(docs: docs), collections: {}, data: {}, pages: [], source: '.')
    TopicArchives::Generator.new.generate(site)
    medium = site.data['topic_tags'].find { |e| e['label'] == 'medium' }
    assert_equal 12, medium['items'].size, 'Medium tags show every post, not a count-only link'
    assert_equal 'post-11', medium['items'].first.data['title'], 'Quality is the fallback before readership is established'
    rare = site.data['topic_tags'].find { |e| e['label'] == 'rare' }
    assert_match %r{\A/tags/(?:page/\d+/)?#tag-rare\z}, rare['url']
    redirect = site.pages.find { |p| p.dir == 'tags/rare' }
    assert_equal rare['url'], redirect.data['topic_redirect_url']
    assert_equal false, redirect.data['sitemap']
    quality = site.data['topic_quality'].first['values'].first
    assert_equal 5, quality['items'].size
  end

  def test_landing_groups_are_paginated_and_cloud_targets_are_stable
    docs = 70.times.map { |i| doc("post-#{i}", ["tag-#{i}"]) }
    site = OpenStruct.new(posts: OpenStruct.new(docs: docs), collections: {}, data: {}, pages: [], source: '.')
    TopicArchives::Generator.new.generate(site)
    groups = site.data['topic_tag_groups']
    assert_equal 70, groups.sum(&:size)
    assert groups.all? { |entries| entries.size <= 25 }
    site.data['topic_tags'].each do |entry|
      assert_equal 1, entry['items'].size
      assert_includes entry['url'], "#tag-#{entry['anchor']}"
    end
  end

  def test_preview_budget_and_wiki_ranking_ignore_legacy_self_scores
    docs = 45.times.map { |i| doc("post-#{i}", ["group-#{i / 9}"], i) }
    ranked = doc('ranked', ['group-0'], 1)
    ranked.url = '/wiki/ranked/'
    ranked.data['wiki_rank'] = {'ranked' => true, 'rank' => 2}
    unranked = doc('unranked', ['group-0'], 999)
    unranked.url = '/wiki/unranked/'
    unranked.data['wiki_rank'] = {'ranked' => false}
    site = OpenStruct.new(posts: OpenStruct.new(docs: docs), collections: {'knowledge' => OpenStruct.new(docs: [unranked, ranked])}, data: {}, pages: [], source: '.')
    TopicArchives::Generator.new.generate(site)
    assert site.data['topic_tag_groups'].all? { |entries| entries.sum { |e| e['items'].size } <= 80 }
    items = site.data['topic_tags'].find { |e| e['label'] == 'group-0' }['items']
    assert_equal ranked, items.first
    assert_equal unranked, items.last, 'Legacy wiki /10 scores cannot outrank blog editorial quality'
  end

  def test_slug_collisions_and_unknown_values_are_not_lost
    docs = [doc('a', ['C++', 'C#']), doc('b', ['日本語'])]
    docs[0].data['confidence'] = 'new-evidence'
    site = OpenStruct.new(posts: OpenStruct.new(docs: docs), collections: {}, data: {}, pages: [], source: '.')
    TopicArchives::Generator.new.generate(site)
    urls = site.data['topic_tags'].map { |t| t['url'] }
    assert_equal 3, urls.uniq.length
    assert urls.all? { |url| url.match?(%r{\A/tags/#tag-[^/]+\z}) }
    assert site.data['topic_quality'].find { |g| g['field'] == 'confidence' }['values'].any? { |v| v['label'] == 'new-evidence' }
    assert site.pages.all? { |p| p.data['sitemap'].is_a?(Hash) || p.data['sitemap'] == false }
    anchors = site.data['topic_tags'].flat_map { |tag| [tag['anchor'], tag['legacy_anchor']].compact }
    assert_equal anchors.uniq, anchors, 'Canonical and legacy anchors must be unique'
  end

  def test_undated_collection_items_do_not_display_or_sort_by_build_date
    post = doc('dated-post', ['dates'])
    wiki = doc('undated-wiki', ['dates'])
    wiki.url = '/wiki/undated-wiki/'
    project = doc('dated-project', ['dates'])
    project.url = '/projects/dated-project/'
    project.data['date'] = project.date
    site = OpenStruct.new(posts: OpenStruct.new(docs: [post]), collections: {'knowledge' => OpenStruct.new(docs: [wiki]), 'projects' => OpenStruct.new(docs: [project])}, data: {}, pages: [], source: '.')
    TopicArchives::Generator.new.generate(site)
    assert_nil wiki.data['topic_date']
    assert_equal post.date, post.data['topic_date']
    assert_equal project.date, project.data['topic_date']
  end

  def test_section_ids_do_not_collide_with_legacy_cloud_anchors
    docs = [doc('a', ['ruby', 'tag-ruby', 'tag-ruby-section'])]
    site = OpenStruct.new(posts: OpenStruct.new(docs: docs), collections: {}, data: {}, pages: [], source: '.')
    TopicArchives::Generator.new.generate(site)
    ids = site.data['topic_tags'].flat_map { |e| [e['anchor'], e['legacy_anchor'], e['section_anchor']].compact }
    assert_equal ids.uniq, ids
    assert site.data['topic_tags'].all? { |e| e['section_url'].end_with?("##{e['section_anchor']}") }
  end

  def test_literal_hash_shaped_tag_does_not_overwrite_an_archive
    collision = "c-#{Digest::SHA256.hexdigest('C++')[0, 10]}"
    values = ['C++', 'C#', collision]
    result = TopicArchives::Generator.new.paths(values)
    assert_equal 3, result.values.uniq.size
    assert_equal result, TopicArchives::Generator.new.paths(values.reverse)
  end
end
