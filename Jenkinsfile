pipeline {
    agent {
        label 'cypress-node'
    }

    triggers {
        cron('30 20 * * 0-5')
    }

    options {
        ansiColor('xterm')
        buildDiscarder(logRotator(numToKeepStr: '20', artifactNumToKeepStr: '20'))
        disableConcurrentBuilds()
        skipDefaultCheckout()
    }

    environment {
        ALLURE_PATH = 'testes/ui/allure-results'
        WORKSPACE_DIR = "${env.WORKSPACE}"
        CYPRESS_VERSION = '14.5.2'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Executar') {
            steps {
                script {
                    catchError(buildResult: 'UNSTABLE', stageResult: 'UNSTABLE') {
                        withDockerRegistry(credentialsId: 'jenkins_registry', url: 'https://registry.sme.prefeitura.sp.gov.br/repository/sme-registry/') {
                            withCredentials([file(credentialsId: "cypress_env_signa", variable: 'env')]){
                                sh '''
                                    touch testes/ui/.env
                                    cp "$env" "testes/ui/.env"
                                    docker pull registry.sme.prefeitura.sp.gov.br/devops/cypress-agent:14.5.2
                                    docker run \
                                        --rm \
                                        -e TERM=xterm \
                                        -e CI=true \
                                        -e CYPRESS_VERSION=${CYPRESS_VERSION} \
                                        -v "$WORKSPACE/testes/ui:/app" \
                                        -w /app \
                                        registry.sme.prefeitura.sp.gov.br/devops/cypress-agent:14.5.2 \
                                        sh -c "rm -rf allure-results allure-report node_modules package-lock.json && \
                                            npm install && \
                                            npm install cypress@\"$CYPRESS_VERSION\" \
                                            @shelex/cypress-allure-plugin@2.41.2 mocha-allure-reporter@1.4.0 crypto-js@4.1.1 --save-dev && \
                                            if node scripts/sorry_cypress_disponivel.js; then \
                                                npx cypress-cloud run \
                                                    --parallel \
                                                    --record \
                                                    --browser chrome \
                                                    --reporter mocha-allure-reporter \
                                                    --reporter-options reportDir=allure-results \
                                                    --ci-build-id SME-SIGNA_JENKINS-MANUAL-${BUILD_NUMBER}; \
                                            else \
                                                npx cypress run \
                                                    --browser chrome \
                                                    --headless \
                                                    --reporter mocha-allure-reporter \
                                                    --reporter-options reportDir=allure-results; \
                                            fi; \
                                            TEST_EXIT=\\$?; \
                                            chown 1001:1001 * -R || true ; \
                                            chmod 777 * -R || true ; \
                                            exit \\$TEST_EXIT"
                                '''
                            }
                        }
                    }
                    echo "Testes Cypress finalizados."
                }
            }
        }

        stage('Gerar Relatorio Allure') {
            steps {
                script {
                    catchError(buildResult: 'SUCCESS', stageResult: 'SUCCESS') {
                        def hasResults = fileExists("${ALLURE_PATH}") && sh(script: "ls -A ${ALLURE_PATH} | wc -l", returnStdout: true).trim() != "0"

                        if (hasResults) {
                            echo "Gerando relatorio Allure..."
                            sh """
                                export JAVA_HOME=\$(dirname \$(dirname \$(readlink -f \$(which java)))); \
                                export PATH=\$JAVA_HOME/bin:/usr/local/bin:\$PATH; \
                                allure generate ${ALLURE_PATH} --clean --output testes/ui/allure-report; \
                                cd testes/ui; \
                                zip -r allure-results-${BUILD_NUMBER}-\$(date +"%d-%m-%Y").zip allure-results
                            """
                        } else {
                            echo "Nenhum resultado Allure encontrado em ${ALLURE_PATH}."
                        }
                    }
                }
            }
        }
    }

    post {
        always {
            script {
                // 1o — Allure plugin (deve rodar ANTES do Docker cleanup)
                if (fileExists("${ALLURE_PATH}") && sh(script: "ls -A ${ALLURE_PATH} | wc -l", returnStdout: true).trim() != "0") {
                    allure includeProperties: false, jdk: '', results: [[path: "${ALLURE_PATH}"]]
                } else {
                    echo "Resultados do Allure nao encontrados ou vazios, plugin nao sera acionado."
                }

                // 2o — Arquivar zip de resultados
                def zipExists = sh(script: "ls testes/ui/allure-results-*.zip 2>/dev/null || true", returnStdout: true).trim()
                if (zipExists) {
                    archiveArtifacts artifacts: 'testes/ui/allure-results-*.zip', fingerprint: true
                } else {
                    echo "Nenhum .zip de Allure encontrado para arquivamento."
                }

                // 3o — Docker cleanup (por ultimo, apos Allure ter lido os resultados)
                withDockerRegistry(credentialsId: 'jenkins_registry', url: 'https://registry.sme.prefeitura.sp.gov.br/repository/sme-registry/') {
                    sh '''
                        docker pull registry.sme.prefeitura.sp.gov.br/devops/cypress-agent:14.5.2
                        docker run \
                            --rm \
                            -e CI=true \
                            -v "$WORKSPACE/testes/ui:/app" \
                            -w /app \
                            registry.sme.prefeitura.sp.gov.br/devops/cypress-agent:14.5.2 \
                            sh -c "rm -rf node_modules/ || true && chown 1001:1001 * -R || true && chmod 777 * -R || true"
                    '''
                }
            }
        }

        success  { sendTelegram("<b>SUCESSO! ✅</b>")    }
        unstable { sendTelegram("<b>INSTAVEL ⚠️</b>")  }
        failure  { sendTelegram("<b>FALHA ❌</b>")      }
        aborted  { sendTelegram("<b>CANCELADO 🚫</b>") }
    }
}


def sendTelegram(message) {
    def messageTemplate = (
        "<b>Job Name:</b> <a href='${JOB_URL}'>${JOB_NAME}</a>\n\n" +
        "<b>Status:</b> ${message}\n" +
        "<b>Build Number:</b> ${BUILD_DISPLAY_NAME}\n" +
        "<b>Log:</b> <a href='${env.BUILD_URL}console'>Ver console output</a>"
    )
    def encodedMessage = URLEncoder.encode(messageTemplate, "UTF-8")

    withCredentials([string(credentialsId: 'telegramTokensigpae', variable: 'TOKEN'),
                     string(credentialsId: 'telegramChatIdsigpae', variable: 'CHAT_ID')]) {
        def response = httpRequest(
            consoleLogResponseBody: true,
            contentType: 'APPLICATION_JSON',
            httpMode: 'GET',
            url: 'https://api.telegram.org/bot' + "$TOKEN" + '/sendMessage?text=' + encodedMessage + '&chat_id=' + "$CHAT_ID" + '&parse_mode=HTML&disable_web_page_preview=true',
            validResponseCodes: '200'
        )
        return response
    }
}
