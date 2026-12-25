Feature: Tracks made of several segments
  A recorder that was paused leaves a gap between two segments of a track.

  Background:
    Given a Chromium browser using the local plugin

  # https://github.com/Raruto/leaflet-elevation/issues/237
  @issue-237
  Scenario: Only the gaps between segments are masked
    Given an elevation control without optional integrations
    When I load a track of 4 segments right after adding the control
    Then the profile mask covers the 3 gaps and none of the segments
    And no browser errors have occurred
