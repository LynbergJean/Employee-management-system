install: 
	cd backend && pip install -r requirements.txt


run:
	cd backend && uvicorn app.main:app --reload

test:
	cd backend && pytest tests/
	
test-cov:
	cd backend && pytest --cov=app tests/

rm-cache:
	find . -type d -name __pycache__ -exec rm -rf {} +

fe-install:
	cd frontend && npm install

fe-run:
	cd frontend &&npm run dev

fe-test:
	cd frontend && npm run test

fe-test-cov:
	cd frontend && npm run coverage

fe-build:
	cd frontend && npm run build
# Build terraform/lambda.zip from the current backend code, for Linux x86_64 Python 3.11 (the Lambda runtime)
PYTHON ?= python3
lambda:
	rm -rf backend/lambda_package terraform/lambda.zip
	$(PYTHON) -m pip install -r backend/requirements.txt --target backend/lambda_package --platform manylinux2014_x86_64 --implementation cp --python-version 3.11 --only-binary=:all: --upgrade
	cp -R backend/app backend/lambda_package/app
	cd backend/lambda_package && zip -qr ../../terraform/lambda.zip . -x "*/__pycache__/*"
