Feature: Totals of a track recorded in several segments
  A recorder that was paused leaves a gap between two segments of a track.

  Background:
    Given a Chromium browser using the local plugin

  Scenario: Gaps between segments count by default
    When I load 3 separate segments with the default options
    Then the total distance covers the 3 segments and the 2 gaps between them
    And the total ascent is 200 metres
    And no browser errors have occurred

  # https://github.com/Raruto/leaflet-elevation/issues/267
  @issue-267
  Scenario: Gaps between segments are left out of the totals
    When I load 3 separate segments with bridgeGaps disabled
    Then the total distance covers the 3 segments and the 0 gaps between them
    And the total ascent is 0 metres
    And no browser errors have occurred
