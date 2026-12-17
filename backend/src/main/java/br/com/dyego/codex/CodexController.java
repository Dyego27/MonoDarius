package br.com.dyego.codex;

import static br.com.dyego.codex.Domain.*;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class CodexController {
    private final GuideRepository repository;
    private final DraftService draftService;

    public CodexController(GuideRepository repository, DraftService draftService) {
        this.repository = repository;
        this.draftService = draftService;
    }

    @GetMapping("/catalog")
    public Catalog catalog() { return repository.data().catalog(); }

    @PostMapping("/draft")
    public Analysis draft(@RequestBody Draft draft) { return draftService.analyze(draft); }
}
