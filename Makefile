.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara749 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara749 demo

grafico:
	./bin/ara749 grafico > assets/grafico.svg

serve:
	./bin/ara749 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara749 grafico > /tmp/ara749-grafico-check.svg
	diff assets/grafico.svg /tmp/ara749-grafico-check.svg
	./bin/ara749 demo > /dev/null
	./bin/ara749 dividir exemplo/suites.json > /dev/null

clean:
	rm -rf node_modules dist
