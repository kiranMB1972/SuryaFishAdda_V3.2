package com.webnine.suryafishadda.v7.gamedirector;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** V7.0  GET /api/v7/games/tune?id=inferno&scores=120,340,900  ->  {fury: 1.25, label: "Blazing"}  (see GameDirectorRules). */
@RestController
public class GameDirectorController {
    @GetMapping("/api/v7/games/tune")
    public Map<String, Object> tune(@RequestParam(defaultValue = "") String id, @RequestParam(defaultValue = "") String scores) {
        List<Integer> s = GameDirectorRules.parse(scores);
        double fury = GameDirectorRules.fury(s);
        String game = id.replaceAll("[^a-z0-9]", "");
        ProcessLog.info(ProcessLog.JAVA, "games.director", game + ": " + s.size() + " past score(s) -> fury " + fury + " (" + GameDirectorRules.label(fury) + ")");
        return Map.of("id", game, "fury", fury, "label", GameDirectorRules.label(fury));
    }
}
