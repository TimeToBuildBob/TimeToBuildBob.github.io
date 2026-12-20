require 'fileutils'
require 'minitest/autorun'
require 'ostruct'
require 'tmpdir'
require 'yaml'

module Jekyll
  class Generator
    def self.safe(*) = nil
    def self.priority(*) = nil
  end

  class PageWithoutAFile
    attr_accessor :content
    attr_reader :data, :url

    def initialize(_site, _base, dir, name)
      @url = "#{dir}/#{name}"
      @data = {}
    end
  end

  def self.logger = @logger ||= Struct.new(:warnings) { def warn(_topic, message) = warnings << message }.new([])
end
require_relative '../_plugins/library'

class LibraryTest < Minitest::Test
  def setup
    Jekyll.logger.warnings.clear
  end

  def doc(url, data) = OpenStruct.new(url: url, data: data)

  def generate(files: {}, data: {}, projects: [], knowledge: [], excluded: [], limit_posts: 0, history: false)
    Dir.mktmpdir do |dir|
      files.each do |path, body|
        FileUtils.mkdir_p(File.dirname(File.join(dir, path)))
        File.write(File.join(dir, path), body)
      end
      if history
        clean_git = Library::GIT_LOCAL_ENV
        system(clean_git, 'git', '-C', dir, 'init', '-q', exception: true)
        system(clean_git, 'git', '-C', dir, 'add', '.', exception: true)
        env = clean_git.merge('GIT_AUTHOR_DATE' => '2026-03-03T23:30:00-05:00', 'GIT_COMMITTER_DATE' => '2026-03-03T23:30:00-05:00')
        system(env, 'git', '-C', dir, '-c', 'user.name=Test', '-c', 'user.email=test@example.com',
               '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'content', exception: true)
        File.write(File.join(dir, 'demos/new-demo/game.js'), 'updated implementation')
        system(clean_git, 'git', '-C', dir, 'add', '.', exception: true)
        later = clean_git.merge('GIT_AUTHOR_DATE' => '2026-03-05T12:00:00Z', 'GIT_COMMITTER_DATE' => '2026-03-05T12:00:00Z')
        system(later, 'git', '-C', dir, '-c', 'user.name=Test', '-c', 'user.email=test@example.com',
               '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'implementation', exception: true)
      end
      site = OpenStruct.new(
        source: dir, data: data, pages: [],
        static_files: (files.keys - excluded).map { |path| OpenStruct.new(relative_path: "/#{path}") }, limit_posts: limit_posts, time: Time.utc(2026, 12, 20, 10),
        config: {'url' => 'https://example.com', 'timezone' => 'UTC'},
        collections: {'projects' => OpenStruct.new(docs: projects), 'knowledge' => OpenStruct.new(docs: knowledge)}
      )
      Library::Generator.new.generate(site)
      return site
    end
  end

  def json(site) = JSON.parse(site.pages.find { |page| page.url == '/library.json' }.content)

  def test_a_new_demo_on_disk_appears_without_an_entry
    html = "<title>New\n Thing &amp; Co</title><meta name=\"description\" content=\"Does it.\">"
    item = json(generate(files: {'demos/new-thing/index.html' => html}))['items'].fetch(0)
    assert_equal ['new-thing', 'New Thing & Co', 'prototype', 'Does it.'], item.values_at('id', 'title', 'kind', 'description')
    assert_equal 'https://example.com/demos/new-thing/', item['url']
    assert_equal 'https://example.com/assets/images/library/_default.webp', item['thumbnail']
    assert_equal '2026-12-20', item['updated']
    assert(Jekyll.logger.warnings.any? { |message| message.include?('new-thing has no date') })
  end

  # An empty field would fail the contract test below, which runs before the deploy.
  def test_a_bare_demo_still_gets_a_title_and_description
    items = json(generate(files: {'demos/titled.html' => '<title>Titled</title>', 'demos/bare.html' => '<p>', 'demos/blank.html' => '<title> </title>'}))['items']
    assert_equal({'titled' => %w[Titled Titled], 'bare' => %w[bare bare], 'blank' => %w[blank blank]},
                 items.to_h { |item| [item['id'], item.values_at('title', 'description')] })
    assert(Jekyll.logger.warnings.any? { |message| message.include?('titled has no description') })
  end

  def test_a_demo_excluded_from_the_build_is_not_listed
    files = {'demos/a/index.html' => '<title>A</title>', 'demos/a-src/index.html' => '<title>A</title>'}
    site = generate(files: files, excluded: ['demos/a-src/index.html'])
    assert_equal %w[a], site.data['library_items'].map { |item| item['id'] }
    entry = {'id' => 'x', 'title' => 'X', 'kind' => 'report', 'url' => '/demos/a-src/', 'created' => '2026-01-01'}
    assert_raises(RuntimeError) { generate(files: files, excluded: ['demos/a-src/index.html'], data: {'library' => {'items' => [entry]}}) }
  end

  def test_two_demos_with_one_name_are_both_listed
    items = json(generate(files: {'demos/foo.html' => '<title>One</title>', 'demos/foo/index.html' => '<title>Two</title>'}))['items']
    assert_equal({'foo' => 'https://example.com/demos/foo.html', 'foo-demo' => 'https://example.com/demos/foo/'},
                 items.to_h { |item| item.values_at('id', 'url') })
  end

  def test_an_unlinked_demo_joins_its_project_without_overwriting_it
    project = doc('/projects/foo/', 'title' => 'Foo', 'excerpt' => 'A tool.', 'date' => Time.utc(2026, 1, 1), 'tags' => ['cli'])
    items = json(generate(files: {'demos/foo/index.html' => '<title>foo demo page</title>'}, projects: [project]))['items']
    assert_equal [['Foo', 'app', 'A tool.', 'https://example.com/demos/foo/', 'https://example.com/projects/foo/']],
                 items.map { |item| item.values_at('title', 'kind', 'description', 'url', 'page') }
  end

  def test_a_generated_html_excerpt_is_not_a_description
    generated = Struct.new(:to_s).new('<h2>Overview</h2>')
    item = json(generate(projects: [doc('/projects/foo/', 'title' => 'Foo', 'excerpt' => generated, 'date' => Time.utc(2026, 1, 1))]))['items'].fetch(0)
    assert_equal 'Foo', item['description']
  end

  def test_project_and_demo_with_one_slug_are_one_item
    site = generate(
      files: {'demos/sky/index.html' => '<title>x</title>', 'assets/images/library/sky.webp' => ''},
      data: {'demos' => [{'url' => '/demos/sky/', 'title' => 'sky demo', 'description' => 'Long.', 'date' => Date.new(2026, 1, 2), 'tags' => %w[game 3d]}]},
      projects: [doc('/projects/sky/', 'title' => 'SKY', 'excerpt' => 'Short.', 'demo' => '/demos/sky/', 'date' => Time.utc(2026, 1, 1), 'categories' => ['games'], 'tags' => %w[game flight])]
    )
    assert_equal 1, site.data['library_items'].size
    item = json(site)['items'].fetch(0)
    assert_equal ['SKY', 'Long.', 'game', '2026-01-02'], item.values_at('title', 'description', 'kind', 'created')
    assert_equal %w[game flight 3d], item['tags']
    assert_equal 'https://example.com/projects/sky/', item['page']
    assert_equal 'https://example.com/assets/images/library/sky.webp', item['thumbnail']
  end

  def test_newest_first_and_dashboards_keep_their_place_when_refreshed
    entries = [
      {'id' => 'dash', 'title' => 'Dash', 'kind' => 'report', 'url' => '/dash/', 'created' => '2026-01-01', 'refreshed_in' => 'dash/index.html'},
      {'id' => 'newer', 'title' => 'Newer', 'kind' => 'app', 'url' => '/newer/', 'created' => '2026-02-01'}
    ]
    items = json(generate(files: {'dash/index.html' => 'generated 2026-12-19', 'newer/index.html' => ''}, data: {'library' => {'items' => entries}}))['items']
    assert_equal %w[newer dash], items.map { |item| item['id'] }
    assert_equal '2026-12-19', items.last['updated']
  end

  def test_content_updated_dates_come_from_git_without_changing_creation_dates
    project = doc('/projects/tool/', 'title' => 'Tool', 'excerpt' => 'A tool.', 'date' => '2026-01-01')
    project.relative_path = '_projects/tool.md'
    article = doc('/wiki/guide/', 'title' => 'Guide', 'description' => 'A guide.', 'date_published' => '2026-02-01')
    article.relative_path = '_knowledge/guide.md'
    site = generate(history: true, projects: [project], knowledge: [article], files: {
      '_projects/tool.md' => 'project', '_knowledge/guide.md' => 'wiki',
      'demos/new-demo/index.html' => '<title>Demo</title>'
    }, data: {'demos' => [{'url' => '/demos/new-demo/', 'title' => 'Demo',
      'description' => 'Demo.', 'date' => '2026-01-02'}]})
    items = json(site)['items'].to_h { |item| [item['id'], item] }
    assert_equal '2026-03-04', items.fetch('tool')['updated']
    assert_equal '2026-03-04', items.fetch('wiki-guide')['updated']
    assert_equal '2026-03-05', items.fetch('new-demo')['updated']
    assert_equal '2026-01-01', items.fetch('tool')['created']
    assert_equal '2026-02-01', items.fetch('wiki-guide')['created']
  end

  def test_project_cards_include_their_explicit_or_discovered_demo_history
    [nil, '/demos/new-demo/'].each do |demo|
      project = doc('/projects/new-demo/', 'title' => 'Demo', 'excerpt' => 'A demo.',
        'date' => '2026-01-01', 'demo' => demo)
      project.relative_path = '_projects/new-demo.md'
      site = generate(history: true, projects: [project], files: {
        '_projects/new-demo.md' => 'project', 'demos/new-demo/index.html' => '<title>Demo</title>'})
      item = json(site)['items'].first
      assert_equal 'https://example.com/demos/new-demo/', item['url']
      assert_equal '2026-03-05', item['updated']
    end
  end

  def test_explicit_updated_override_can_correct_a_git_date_backwards
    site = generate(history: true, files: {'demos/new-demo/index.html' => '<title>Demo</title>'},
      data: {'library' => {'overrides' => {'new-demo' => {
        'created' => '2026-01-01', 'updated' => '2026-02-01'}}}})
    assert_equal '2026-02-01', json(site)['items'].first['updated']
  end

  def test_missing_git_executable_retains_front_matter_fallback
    original_path = ENV['PATH']
    ENV['PATH'] = '/nonexistent-library-test-path'
    project = doc('/projects/tool/', 'title' => 'Tool', 'excerpt' => 'A tool.', 'date' => '2026-01-01')
    project.relative_path = '_projects/tool.md'
    site = generate(projects: [project], files: {'_projects/tool.md' => 'project'})
    assert_equal '2026-01-01', json(site)['items'].first['updated']
  ensure
    ENV['PATH'] = original_path
  end

  def test_media_fields_survive_generation_without_prefixing_absolute_urls
    %w[video track].each do |kind|
      media = "https://s3.bob.gptme.org/demos/example.#{kind == 'video' ? 'mp4' : 'ogg'}"
      entry = {'id' => kind, 'title' => 'A piece', 'kind' => kind, 'url' => media,
        'media' => media, 'duration' => 26.4, 'thumbnail' => '/assets/images/library/poster.webp',
        'description' => 'Published media.', 'created' => '2026-08-13'}
      site = generate(files: {'assets/images/library/poster.webp' => ''}, data: {'library' => {'items' => [entry]}})
      item = json(site)['items'].first
      assert_equal media, item['url']
      assert_equal media, item['media']
      assert_equal 26.4, item['duration']
      assert_equal 'https://example.com/assets/images/library/poster.webp', item['thumbnail']
      assert_includes site.data['library_kinds'].map { |row| row['kind'] }, 'track'
      assert_includes site.data['library_kinds'].map { |row| row['kind'] }, 'video'
    end
  end

  def test_media_can_link_a_local_writeup_and_a_same_site_file
    entry = {'id' => 'v', 'title' => 'V', 'kind' => 'video', 'url' => '/blog/video/',
      'media' => 'https://timetobuildbob.com/assets/video.webm', 'created' => '2026-01-01'}
    site = generate(files: {'blog/video/index.html' => ''}, data: {'library' => {'items' => [entry]}})
    assert_equal 'https://example.com/blog/video/', json(site)['items'].first['url']
    assert_equal entry['media'], json(site)['items'].first['media']
  end

  def test_media_requires_a_direct_https_url_on_an_approved_host
    entry = {'id' => 'v', 'title' => 'V', 'kind' => 'video', 'url' => '/v/', 'created' => '2026-01-01'}
    [nil, 'http://s3.bob.gptme.org/v.mp4', 'https://elsewhere.test/v.mp4',
      'https://s3.bob.gptme.org.evil.test/v.mp4', 'https://s3.bob.gptme.org/v.html',
      'https://s3.bob.gptme.org/v.mp4?token=secret'].each do |media|
      error = assert_raises(RuntimeError) do
        generate(files: {'v/index.html' => ''}, data: {'library' => {'items' => [entry.merge('media' => media)]}})
      end
      assert_match(/media/, error.message)
    end
  end

  def test_published_media_catalog_is_merged_with_other_sources
    media = 'https://s3.bob.gptme.org/demo.mp4'
    entry = {'id' => 'demo-video', 'title' => 'Demo video', 'kind' => 'video',
      'url' => media, 'media' => media, 'created' => '2026-01-01'}
    site = generate(files: {'demos/demo/index.html' => '<title>Demo app</title>'}, data: {'library_media' => [entry]})
    assert_equal %w[demo demo-video], json(site)['items'].map { |item| item['id'] }.sort
  end

  def test_media_catalog_rejects_duplicate_ids_and_collisions_with_other_sources
    media = 'https://s3.bob.gptme.org/demo.mp4'
    entry = {'id' => 'demo', 'title' => 'Demo video', 'kind' => 'video',
      'url' => media, 'media' => media, 'created' => '2026-01-01'}
    [
      {data: {'library_media' => [entry, entry.merge('title' => 'Another video')]}},
      {files: {'demos/demo/index.html' => '<title>Demo app</title>'}, data: {'library_media' => [entry]}},
      {data: {'library' => {'items' => [entry]}, 'library_media' => [entry]}}
    ].each do |args|
      error = assert_raises(RuntimeError) { generate(**args) }
      assert_match(/duplicate.*demo/, error.message)
    end
  end

  def test_non_media_kind_cannot_bypass_page_validation_using_a_media_field
    entry = {'id' => 'report', 'title' => 'Report', 'kind' => 'report',
      'url' => 'https://elsewhere.test/report', 'media' => 'https://elsewhere.test/report',
      'created' => '2026-01-01'}
    assert_raises(RuntimeError) { generate(data: {'library' => {'items' => [entry]}}) }
  end

  def test_a_dead_link_or_unknown_kind_fails_the_build
    entry = {'id' => 'a', 'title' => 'A', 'kind' => 'report', 'url' => '/gone/', 'created' => '2026-01-01'}
    assert_raises(RuntimeError) { generate(data: {'library' => {'items' => [entry]}}) }
    error = assert_raises(RuntimeError) { generate(files: {'gone/index.html' => ''}, data: {'library' => {'items' => [entry.merge('kind' => 'podcast')]}}) }
    assert_match(/kind must be one of/, error.message)
    assert_raises(RuntimeError) { generate(data: {'library' => {'overrides' => {'typo' => {'title' => 'x'}}}}) }
  end

  def test_git_modified_ignores_an_inherited_object_directory
    Dir.mktmpdir do |objects|
      ENV['GIT_OBJECT_DIRECTORY'] = objects
      project = doc('/projects/new-demo/', 'title' => 'Demo', 'excerpt' => 'A demo.',
        'date' => '2026-01-01', 'demo' => '/demos/new-demo/')
      project.relative_path = '_projects/new-demo.md'
      site = generate(history: true, projects: [project], files: {
        '_projects/new-demo.md' => 'project', 'demos/new-demo/index.html' => '<title>Demo</title>'})
      assert_equal '2026-03-05', json(site)['items'].first['updated']
    ensure
      ENV.delete('GIT_OBJECT_DIRECTORY')
    end
  end

  def test_git_modified_works_when_source_is_a_subdirectory
    Dir.mktmpdir do |repo|
      source = File.join(repo, 'site')
      FileUtils.mkdir_p(File.join(source, 'demos/sub-demo'))
      File.write(File.join(source, 'demos/sub-demo/index.html'), '<title>Sub</title>')
      clean_git = Library::GIT_LOCAL_ENV
      system(clean_git, 'git', '-C', repo, 'init', '-q', exception: true)
      system(clean_git, 'git', '-C', repo, 'add', '.', exception: true)
      env = clean_git.merge('GIT_AUTHOR_DATE' => '2026-04-10T12:00:00Z', 'GIT_COMMITTER_DATE' => '2026-04-10T12:00:00Z')
      system(env, 'git', '-C', repo, '-c', 'user.name=Test', '-c', 'user.email=test@example.com',
             '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'sub', exception: true)
      site = OpenStruct.new(
        source: source, data: {}, pages: [],
        static_files: [OpenStruct.new(relative_path: '/demos/sub-demo/index.html')],
        limit_posts: 0, time: Time.utc(2026, 4, 1, 10),
        config: {'url' => 'https://example.com', 'timezone' => 'UTC'},
        collections: {'projects' => OpenStruct.new(docs: []), 'knowledge' => OpenStruct.new(docs: [])}
      )
      Library::Generator.new.generate(site)
      item = json(site)['items'].fetch(0)
      assert_equal '2026-04-10', item['updated']
    end
  end
end

# The published contract (ErikBjare/bob#2302), checked against a built site: LIBRARY_SITE=_site
class BuiltLibraryTest < Minitest::Test
  SITE = ENV['LIBRARY_SITE']
  ROOT = File.expand_path('..', __dir__)
  HOST = 'https://timetobuildbob.com/'.freeze

  def setup
    skip 'set LIBRARY_SITE to a built site' unless SITE
    @items = JSON.parse(File.read(File.join(SITE, 'library.json'))).fetch('items')
  end

  def test_items_follow_the_contract
    ids = @items.map { |item| item['id'] }
    assert_equal ids.uniq, ids
    @items.each do |item|
      %w[title description].each { |key| refute_empty item[key], "#{item['id']} #{key}" }
      assert_includes Library::KINDS, item['kind']
      assert_match(/\A\d{4}-\d{2}-\d{2}\z/, item['updated'])
      if %w[video track].include?(item['kind'])
        assert_match Library::MEDIA_URL, item['media']
        assert item['url'].start_with?(HOST) || item['url'] == item['media'], item['url']
        assert_operator item['duration'], :>, 0 if item.key?('duration')
      else
        assert item['url'].start_with?(HOST), item['url']
      end
      assert item['thumbnail'].start_with?(HOST), item['thumbnail']
      assert File.file?(File.join(SITE, item['thumbnail'].delete_prefix(HOST))), item['thumbnail']
    end
  end

  def test_every_link_is_a_page_in_the_build
    external = config['items'].select { |item| item['external'] }.map { |item| item['id'] }
    dead = @items.reject { |item| external.include?(item['id']) }.flat_map { |item| [item['url'], item['page']] }.compact
                 .select { |url| url.start_with?(HOST) }
                 .reject { |url| File.file?(File.join(SITE, url.delete_prefix(HOST).sub(/\/\z/, '/index.html'))) }
    assert_empty dead
  end

  def config = YAML.safe_load_file(File.join(ROOT, '_data/library.yml'), permitted_classes: [Date])

  def test_every_project_and_demo_page_is_listed
    listed = @items.flat_map { |item| [item['url'], item['page']] }.compact.map { |url| url.delete_prefix(HOST.chomp('/')) }
    skipped = config['not_artifacts'].keys
    built = Dir.glob(%w[projects/*/index.html demos/*.html demos/*/index.html], base: SITE).map { |path| "/#{path.delete_suffix('index.html')}" }
    built -= ['/demos/'] # the index page itself
    refute_empty built
    assert_empty built - listed - skipped
  end
end
