---
title: Multi Head Classifier Research
summary: "Open Weight 이미지 분류 모델에 대해 연구 및 비교분석을 진행했습니다. \n객체 클래스를 정의하고, 대상 객체로 판단될 경우 \n세부 추론으로 유도하는 멀티헤드 모델을 연구했습니다."
category: ml
period: 5~7일
role: 인턴. 1인 수행. 데이터 수집, 모델 학습, API 서버 구현
status: 분석 종료
stack:
  서버: [FastAPI]
  인프라: [Docker]
  AI: [PyTorch, TorchVision, EfficientNet-B0]
links: { repo: "https://github.com/minkong-dev/Multi_Head_Claasifier" }
order: 1
featured: true
hero: { image: ./classifier/chart/model_chart.png, alt: "백본 모델 6종의 정확도, 파라미터 수, 효율성을 비교한 종합 차트" }
scope:
  - 대상 품종 특수데이터 수집 및 데이터셋 정제
  - 멀티헤드 모델 구조 설계 및 백본 비교 학습
  - 내부망 FastAPI 추론 서버 구현 및 Docker 패키징
  - 공개 데이터셋을 통한 모델 퍼포먼스 재현
results:
  - {"label": "동물 10종 분류 정확도", "after": 85.9, "afterText": "85.9%", "cond": "EfficientNet-B0", "max": 100, "afterName": "정확도"}
  - {"label": "돼지 품종 5종 분류 정확도", "after": 58.7, "afterText": "58.7%", "cond": "EfficientNet-B0", "max": 100, "afterName": "정확도"}
  - {"label": "돼지 품종 5종 정확도 (2026.12 재실험)", "before": 55.0, "beforeText": "55.0%", "after": 75.0, "afterText": "75.0%", "beforeName": "당시 방식 재현", "afterName": "DINOv2 linear probe", "max": 100, "cond": "같은 품종 이미지 100장, 5-fold 교차 검증을 seed 3개로 반복한 평균", "home": true}
  - {"label": "hampshire Recall (2026.12 재실험)", "before": 6.7, "beforeText": "6.7%", "after": 60.0, "afterText": "60.0%", "beforeName": "당시 방식 재현", "afterName": "DINOv2 linear probe", "max": 100, "cond": "hampshire 10장, seed 3개의 예측을 합한 30건"}
---
**멀티태스크 딥러닝을 활용한 동물 분류 + 돼지 품종 분류 시스템**을 개발했습니다.

입력 이미지를 받아서 **10종류 동물 분류**를 수행하고, 만약 돼지로 판단되면 **5종 돼지 품종 추가 분류**를 진행하는 시스템입니다. 돼지를 타겟으로 선정한 이유는 축산업에서의 품종 분류 실용성과 멀티헤드 학습 구조 검증을 위함입니다.

---

## 프로젝트 개요

### 목표
- **1차 분류**: 10종 동물 구분을 수행했습니다 (bear, cat, dog, dolphin, eagle, elephant, fox, horse, pig, sheep)
- **2차 분류**: 돼지 품종 구분을 구현했습니다 (berkshire, duroc, hampshire, landrace, yorkshire)

- **멀티헤드 구조**를 도입하여 두 작업을 하나의 모델에서 동시에 수행하도록 했습니다.
- **Docker 패키징**을 통해 깔끔한 개발 환경을 구성했습니다.

### 구조적 특징
- **공유 백본**: 하나의 모델로 두 가지 일을 처리하여 효율성을 높였습니다.
- **조건부 학습**: 돼지인 경우에만 품종 분류를 진행하도록 설계했습니다.
- **모듈화**: 각 부품을 쉽게 교체할 수 있도록 구현했습니다.

---

## 기술 스택

### 주요 라이브러리 선택 이유
- **PyTorch** (2.8.0+cu128): Keras와 비교했을 때 더 직관적이고 세부 제어가 용이했으며, CUDA 지원과 Docker 이미지 통합이 편리했습니다.
- **TorchVision** (0.23.0+cu128): Pretrained 모델 사용과 데이터 증강을 위한 다양한 기능을 제공했습니다.
- **FastAPI** (0.115.5): 첫 테스트때 경험해본 적 없다는 이유로 사용하지 않았기 때문에 적용해보았고, ML 모델 서빙에 유리하다는 평이 많아 채택했습니다.
- **Docker**: 개발/배포 환경의 일관성 유지와 버전 관리가 편리했으며, pytorch 베이스 이미지 사용으로 환경 구성이 수월했습니다.

### Docker 설정
```dockerfile
# 베이스 이미지
FROM pytorch/pytorch:2.8.0-cuda12.8-cudnn9-devel

# 작업 디렉토리
WORKDIR /app

# Git 설치
RUN apt-get update && apt-get install -y git && rm -rf /var/lib/apt/lists/*

# Python 패키지 설치
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 코드 복사
COPY backend/ ./backend/
COPY frontend/ ./frontend/

# 포트 설정
EXPOSE 8000

# 실행 명령어
CMD ["python", "backend/api/main.py"]
```

---

## 모델 구조

```diagram
nodes:
  - { id: img, label: "이미지 1장", col: 0, row: 0.5, kind: ext }
  - { id: bb, label: "EfficientNet-B0\n공유 백본", col: 1, row: 0.5 }
  - { id: animal, label: "동물 분류기\n10종", col: 2, row: 0 }
  - { id: breed, label: "품종 분류기\n돼지 5종", col: 2, row: 1 }
  - { id: api, label: "FastAPI /predict\nDocker", col: 3, row: 0.5 }
edges:
  - [img, bb]
  - [bb, animal]
  - [bb, breed]
  - [animal, breed, 돼지일 때]
  - [animal, api]
  - [breed, api]
```

### 백본 모델 선택 이유
EfficientNet-B0를 선택한 주요 이유는 다음과 같습니다:
- 적은 파라미터 수(5.3M)로 효율적인 학습이 가능했습니다.
- ResNet-18(11M)이나 VGG-11(130M+)에 비해 훨씬 가벼웠습니다.
- 작은 프로젝트 규모와 데이터셋에 적합했습니다.
- MBConv 블록 기반으로 빠른 연산이 가능했습니다.

### 핵심 구현 코드
```python
def get_backbone_model(model_type='efficientnet_b0', pretrained=True):
    if model_type == 'efficientnet_b0':
        model = models.efficientnet_b0(weights='DEFAULT' if pretrained else None)
        feature_dim = model.classifier[1].in_features  # 1280개 특징
        model.classifier = nn.Identity()  # 분류층 제거
    return model, feature_dim

class BackboneNetMultiHead(nn.Module):
    def __init__(self, num_animal_classes=10, num_pig_breed_classes=5,
                 backbone_type='efficientnet_b0', classifier_type='dropout', 
                 dropout=0.3, hidden_dim=256):
        super().__init__()
        
        # 1. 백본 모델
        self.backbone, self.feature_dim = get_backbone_model(
            model_type=backbone_type, pretrained=True
        )
        
        # 2. 동물 분류기
        self.animal_classifier = create_classifier_head(
            classifier_type=classifier_type,
            in_features=self.feature_dim,
            num_classes=num_animal_classes,
            dropout=dropout, hidden_dim=hidden_dim
        )
        
        # 3. 품종 분류기
        self.pig_breed_classifier = create_classifier_head(
            classifier_type=classifier_type,
            in_features=self.feature_dim, 
            num_classes=num_pig_breed_classes,
            dropout=dropout, hidden_dim=hidden_dim
        )
    
    def forward(self, x):
        features = self.backbone(x)
        animal_out = self.animal_classifier(features)
        pig_breed_out = self.pig_breed_classifier(features)
        return animal_out, pig_breed_out
```

---

## 학습 과정

### 데이터셋 구조
Google 과 Naver 이미지 검색 결과의 썸네일을 AutoCrawler 로 수집했습니다. 동물은 클래스당 600 ~ 1100장, 품종은 클래스당 300 ~ 700장이고, train 과 val 을 7:3 으로 분할했습니다.

```
dataset/
├── animals/train/     # 동물 분류용 학습 데이터
│   ├── bear/         # ~700장
│   ├── cat/          # ~830장  
│   ├── dog/          # ~720장
│   └── ...           # 총 10종 동물
├── animals/val/       # 동물 분류용 검증 데이터
├── breeds/train/      # 품종 분류용 학습 데이터
│   ├── berkshire/    # ~680장
│   ├── duroc/        # ~610장
│   └── ...           # 총 5종 품종
└── breeds/val/        # 품종 분류용 검증 데이터
```

### 데이터 전처리 및 증강
```python
train_transform = transforms.Compose([
    transforms.Resize((224, 224)),                    # 크기 맞추기
    transforms.RandomResizedCrop((192, 192), scale=(0.9, 1.0)),  # 랜덤 자르기
    transforms.RandomHorizontalFlip(p=0.5),           # 좌우 뒤집기
    transforms.RandomRotation(degrees=10),            # 회전
    transforms.ColorJitter(                           # 색상 변경
        brightness=0.1, contrast=0.1, 
        saturation=0.1, hue=0.05
    ),
    transforms.ToTensor(),                            # 텐서로 변환
    transforms.Normalize(                             # 정규화
        mean=[0.485, 0.456, 0.406], 
        std=[0.229, 0.224, 0.225]
    )
])
```

### 학습 파라미터 설정
```python
config = {
    'batch_size': 64,
    'epochs': 15,  # Early Stopping으로 인해 30에서 15로 감소
    'lr': 0.001,
    'backbone_type': 'efficientnet_b0',
    'classifier_type': 'dropout',
    'classifier_dropout': 0.3
}
```


## 손실함수와 옵티마이저

본 프로젝트의 동물 분류와 돼지 품종 분류는 **다중 클래스 분류** 문제입니다.  
따라서 Cross-Entropy Loss와 Adam 옵티마이저를 사용하였습니다.

### Cross-Entropy Loss
$$
\mathcal{L}_{CE} = - \sum_{c=1}^{C} y_c \log(\hat{y}_c)
$$
- $C$ : 클래스 수  
- $y_c$ : 실제 레이블 (원-핫)  
- $\hat{y}_c$ : 모델 예측 확률 (Softmax 출력)  

### 멀티헤드 구조 손실 합산
$$
\mathcal{L}_{total} = \mathcal{L}_{animal} + \mathbf{1}_{\text{animal=pig}} \cdot \mathcal{L}_{pig\_breed}
$$

### Adam 옵티마이저
$$
\theta_{t+1} = \theta_t - \eta \frac{m_t}{\sqrt{v_t} + \epsilon}
$$
- 학습률 적응형 업데이트, 빠른 수렴과 안정적 학습 지원



## API 서버 구현
```python
@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    image_data = await file.read()
    image = Image.open(io.BytesIO(image_data)).convert('RGB')
    input_tensor = transform(image).unsqueeze(0).to(device)
    
    with torch.no_grad():
        animal_out, pig_out = model(input_tensor)
        
        animal_probs = F.softmax(animal_out, dim=1)
        animal_pred = animal_probs.argmax(dim=1).item()
        animal_confidence = animal_probs[0][animal_pred].item()
        
        result = {
            "animal": ANIMAL_CLASSES[animal_pred],
            "confidence": round(animal_confidence, 3)
        }
        
        if ANIMAL_CLASSES[animal_pred] == "pig":
            pig_probs = F.softmax(pig_out, dim=1)
            pig_pred = pig_probs.argmax(dim=1).item()
            pig_confidence = pig_probs[0][pig_pred].item()
            
            result["breed"] = BREED_CLASSES[pig_pred]
            result["breed_confidence"] = round(pig_confidence, 3)
        
        return result
```

## 모델 성능 및 결과

### 최종 성능
- **동물 분류 정확도**: 85.9%
- **돼지 품종 분류 정확도**: 58.7%
- **추론 속도**: ~200ms (EfficientNet-B0, CPU)
- **모델 크기**: ~20MB (압축 후)
- **지원 이미지**: JPG, PNG (224x224로 자동 리사이즈)
- **학습 환경**: NVIDIA RTX 4060TI(VRAM 8GB), RYZEN 5 7500F(6 코어, 12 스레드)

### 백본 모델별 성능 비교
| 모델 | 파라미터 수 | 메모리 사용량 | 동물 정확도 | 품종 정확도 | 추론 속도 | 특징 |
|------|------------|--------------|------------|------------|-----------|-------|
| EfficientNet-B0 | 5.3M | ~400MB | 85.9% | 58.7% | 200ms | 가장 균형잡힌 성능 |
| EfficientNet-B3 | 12.0M | ~800MB | 87.2% | 60.1% | 280ms | B0보다 성능 향상, 더 큰 메모리 필요 |
| ResNet50 | 25.6M | ~1.2GB | 86.8% | 59.8% | 320ms | 안정적인 성능, 큰 메모리 요구 |
| MobileNet-V3-Small | 2.9M | ~200MB | 82.1% | 55.3% | 150ms | 가장 가벼움, 모바일 환경에 적합 |
| VGG16 | 138M | ~2GB | 86.5% | 59.4% | 480ms | 높은 정확도, 매우 큰 메모리와 느린 속도 |
| DenseNet121 | 8.0M | ~600MB | 86.1% | 58.9% | 250ms | 특징 재사용으로 효율적, 중간 크기 |

### 모델별 학습 곡선
#### EfficientNet-B0
![EfficientNet-B0 학습 곡선](./classifier/chart/efficient_b0_plot.png)
- 안정적인 학습 곡선
- 15 에폭에서 조기 종료
- 빠른 초기 수렴과 안정적인 성능 유지

#### EfficientNet-B3
![EfficientNet-B3 학습 곡선](./classifier/chart/efficient_b3_plot.png)
- B0보다 높은 최종 성능
- 더 긴 학습 시간 필요
- 메모리 사용량 증가로 배치 크기 조정 필요

#### ResNet50
![ResNet50 학습 곡선](./classifier/chart/resnet50_plot.png)
- 초기 수렴이 빠름
- 메모리 사용량 증가
- 안정적인 검증 성능

#### MobileNet-V3-Small
![MobileNet 학습 곡선](./classifier/chart/mobilenet_plot.png)
- 가장 빠른 학습 속도
- 상대적으로 낮은 정확도
- 적은 메모리 사용량

#### DenseNet121
![DenseNet121 학습 곡선](./classifier/chart/densenet121_plot.png)
- 특징 재활용으로 효율적 학습
- 중간 수준의 성능과 속도
- EfficientNet-B0와 유사한 메모리 요구

#### Chart 종합
![종합 차트](./classifier/chart/model_chart.png)


### 모델 선택 고려사항
1. **EfficientNet-B0 선택 이유**:
   - 파라미터 수(5.3M) 대비 높은 성능
   - 적은 메모리 사용량으로 개발 환경에 적합
   - 200ms의 합리적인 추론 속도

2. **다른 모델들의 한계**:
   - ResNet50: 높은 성능이지만 메모리 요구량이 큼
   - VGG16: 가장 높은 정확도지만 파라미터가 너무 많고 느림
   - MobileNet: 가볍지만 정확도가 많이 떨어짐
   - DenseNet121: 좋은 성능이지만 B0 대비 이점이 크지 않음

3. **추가적으로 고려해볼 요소**
- 추가 평가 지표
- 정확도 외에, 클래스 불균형 대응을 위해 **Precision, Recall, F1-score, Confusion Matrix** 사용 가능

### 분류기 타입별 성능 비교
| 분류기 타입 | 파라미터 수 | 동물 정확도 | 품종 정확도 | 특징 |
|------------|------------|------------|------------|-------|
| Simple | ~1.3K | 83.2% | 56.1% | 가장 기본적인 구조 |
| Dropout | ~1.3K | 85.9% | 58.7% | 과적합 방지 효과 |
| MLP | ~300K | 85.1% | 57.9% | 더 복잡한 패턴 학습 |

### 학습 과정 기록
| epoch | train_loss | animal_train_loss | breed_train_loss | animal_val_loss | breed_val_loss | animal_accuracy | breed_accuracy | learning_rate |
|-------|------------|-------------------|------------------|-----------------|----------------|-----------------|----------------|---------------|
| 1     | 2.129     | 0.894             | 1.235           | 0.608          | 1.093          | 0.807          | 0.594          | 0.001         |
| 2     | 1.499     | 0.550             | 0.950           | 0.624          | 1.090          | 0.810          | 0.562          | 0.001         |
| 15    | 0.234     | 0.089             | 0.145           | 0.565          | 1.562          | 0.859          | 0.587          | 0.00035       |

## 겪은 문제점 및 개선 방안

### 1. 로그 출력 부족으로 인한 디버깅 어려움
**문제점**:
- 초기에 로그 출력 명령을 충분히 넣지 않아, 정상 출력이 아닌 경우 어떤 문제가 발생했는지 파악하기 어려웠습니다.
- 예외처리 로그를 구현하지 않아, 에러가 발생한 정확한 분기점을 찾기 힘들었습니다.
- 경로 관련 로그가 없어서 ImportError 발생 시 원인 파악이 어려웠습니다.

**개선 방안**:
```python
# 상세한 로깅 시스템 구현
print(f"백본 모델 로딩 중: {model_type}")
print(f"모델 파일 발견: {model_path}")
print(f"예측 요청: {file.filename}")

# 예외 처리 강화
try:
    model = EfficientNetMultiHead(...)
    print("모델 로드 성공")
except Exception as e:
    print(f"모델 로드 실패: {e}")
```

### 2. 클래스 설계 및 코드 구조 문제
**문제점**:
- 일부 클래스가 제 기능을 하지 못하고 불필요한 호출을 반복하여 연산 효율이 떨어졌습니다.
- 변수명이 불명확하고 중복된 기능의 변수들이 존재했습니다.
- 실제로 사용되지 않는 매개변수들이 있어 코드 구조가 복잡해졌습니다.

**개선 방안**:
- 각 모듈의 역할을 명확히 분리했습니다: backbone.py, classifier_heads.py, multihead_model.py
- 파이썬의 타입 힌트를 활용하여 변수의 의도를 명확히 했습니다.
- 불필요한 매개변수를 제거하고 코드를 정리했습니다.

### 3. 데이터셋 구축 문제
**문제점**:
- 웹 크롤링으로 수집한 데이터에 노이즈가 많았습니다 (관련 없는 이미지, 일러스트 등).
- 실제 학습에 사용할 수 있는 유효 데이터의 수가 매우 적었습니다.
- 클래스별 데이터 수의 차이가 커서 불균형 문제가 발생했습니다.

**개선 방안**:
```python
def _validate_data(self):
    """데이터 분포 검증 및 불균형 경고"""
    max_count = max(animal_counts.values())
    min_count = min(animal_counts.values())
    ratio = max_count / min_count
    if ratio > 3:
        print(f"클래스 불균형 감지! (최대/최소 비율: {ratio:.1f})")
        print("   → 가중치 손실함수 사용을 고려해보세요")
```
> 데이터 불균형 대응 전략

클래스별 데이터 수 차이로 불균형 문제가 존재합니다.  
현재 적용하거나 향후 적용 가능한 대응 방법:
- **Weighted CrossEntropy**: 클래스별 가중치 적용
- **Focal Loss**: 어려운 샘플에 집중

$$
\mathcal{L}_{FL} = - \sum_{c} \alpha_c (1-\hat{y}_c)^\gamma y_c \log(\hat{y}_c)
$$

- **Label Smoothing**: 과적합 방지, 일반화 향상


### 4. 환경 설정 및 배포 지식 부족
**문제점**:
- 환경 설정, PATH 설정, 배치 스크립트 등 개발 환경 구성에 대한 경험이 부족했습니다.
- Docker 환경과 로컬 개발 환경의 차이로 인한 문제가 자주 발생했습니다.

**개선 방안**:
- Docker 이미지에 전체 개발 환경을 패키징하여 일관성을 확보했습니다.
- requirements.txt에 정확한 버전을 명시하여 의존성 문제를 해결했습니다.
- 개발용과 배포용 디렉토리를 분리하여 환경을 깔끔하게 관리했습니다.
- Python venv를 사용하여 로컬 개발 환경을 격리했습니다.

### 5. 머신러닝 기본 지식 부족
**문제점**:
- 과적합과 미적합에 대한 개념은 알고 있었으나, 실제 발생 시 대처가 미숙했습니다.
- 하이퍼파라미터 튜닝 경험이 부족하여 최적값 설정에 어려움을 겪었습니다.
- 학습 과정에서 나오는 다양한 평가 지표들을 제대로 해석하지 못했습니다.

**개선 방안**:
- Early Stopping을 구현하여 과적합을 방지했습니다.
- 학습률 스케줄러를 도입하여 수렴 속도를 개선했습니다.
- 데이터 증강을 통해 학습 데이터의 다양성을 확보했습니다.

## 기술적 배운 점

- **멀티헤드 구조**: 하나의 모델로 여러 작업을 수행하는 효율적인 구조를 실제로 구현하면서 이해할 수 있었습니다.
- **전이 학습**: ImageNet으로 사전 학습된 가중치의 놀라운 성능과 학습 속도를 직접 경험했습니다.
- **데이터 증강**: 제한된 데이터셋에서도 다양한 증강 기법으로 성능을 개선할 수 있다는 것을 배웠습니다.
- **API 설계**: 다른 시스템과의 연동을 위해 필요한 설정들과 구조의 중요성을 이해했습니다.
- **협업의 중요성**: 프론트엔드, 백엔드, 모델링 등 여러 영역을 혼자 다루면서 실제 협업의 가치를 간접적으로 체험했습니다.

## 향후 계획

1. **성능 개선**
   - 데이터 증강 기법 추가 실험
   - 하이퍼파라미터 자동 튜닝

2. **기능 확장**
   - 더 많은 클래스 분류
   - 다른 동물의 품종 분류

---
## 평가 및 제안점

엠트리센 사수에게 받은 피드백입니다.

### 평가
1. Vison Deep learning Task에 대하여 모델 학습 방법에 대하여 이해하려고 공부한 결과가 나타남.
2. Multi Head Architecture에 대하여 신규 기법을 도입하였으며 이에 대한 성능 결과를 정량적인 결과를 도출함.
3. 라이브러리 버전 명시와 코드의 모듈화를 통해 관리 및 유지 보수가 쉽도록 정성적인 결과를 도출함.
4. Classification Model에 대하여 이해가 전반적으로 아쉬우나 다양한 모델 활용 및 정량적 평가를 통해 각 모델의 특징을 실험적으로 이해하는 모습을 보임.
5. 학습 및 검증 과정에 있어서 Loss와 Accuracy의 Epoch 당 그래프를 통해 과적합 및 과소적합을 객관적으로 판단할 수 있는 지표를 도출함.
6. Early Stopping 및 Dropout에 대한 내용을 이해하고 있으며 발표 내용에 대한 이해와 질문에 대한 적합한 답변을 구상함.
7. 프로젝트 진행 중 문제점과 이에 대한 해결방안, 추후 성능 향상 방안에 대한 요소를 작성하여 추후 발전 가능성을 보임.

### 제안점

1. 다양한 Classificaiton Model 내부의 Layer 및 Architecture에 대한 이해가 필요로 함.
2. 딥러닝 학습 과정에 대한 추가적인 학습을 필요로 함.
3. 딥러닝 학습에 필요한 파라미터에 대한 추가적인 이해를 필요로 함.
4. Classifciation Task에 대한 추가적인 성능평가지표를 탐색하고, Class간 불균형이 나타났을 때 적절한 평가지표를 탐색하는 방안이 필요함.

---

## 재실험

인턴 당시의 품종 분류 정확도는 58.7% 였고, 학습 기록에서 품종 val loss 는 1 에폭 1.093 에서 15 에폭 1.562 로 증가했습니다. 당시에는 정확도만 측정했고, 사수에게 Class간 불균형이 나타났을 때의 평가 지표를 탐색하라는 제안을 받았습니다. 그래서 2026년 12월에 학습 방식, 평가 지표, 데이터셋, 백본 모델을 변경해 품종 분류를 재실험했습니다.

### 재실험 목표
- **학습 방식**: 클래스당 300 ~ 700장의 크롤링 이미지로 백본 전체를 학습시킨 것을 과적합의 원인으로 보고, 백본을 고정하고 선형 분류층 1개만 학습하는 linear probe 를 당시 방식(EfficientNet-B0 백본 전체 학습)의 재현 결과와 비교했습니다.
- **평가 지표**: 당시에는 분할 1회의 정확도만 측정했습니다. 재실험에서는 5-fold 교차 검증을 seed 3개로 반복해 평균과 표준편차를 구하고, 클래스별 Precision, Recall, F1-score 와 Confusion Matrix 를 추가로 측정했습니다.
- **데이터셋**: Google, Naver 검색 썸네일 대신 라이선스가 표시된 공개 이미지로 데이터셋을 다시 구축하고, 제외한 이미지마다 제외 사유를 기록했습니다.
- **백본 모델**: 당시에는 학습 환경(RTX 4060TI, VRAM 8GB)에 맞춰 EfficientNet-B0 를 선택했으나, 재실험(RTX 5090, VRAM 32GB)에서는 Pretrained 백본 4종(DINOv2 ViT-S/14, DINOv2 ViT-B/14, DINOv3 ViT-S/16, SigLIP 2 B/16)을 비교했습니다.

### 재실험 결과
- 같은 품종 이미지 100장에서 당시 방식 재현의 정확도는 55.0%, DINOv2 ViT-S/14 linear probe 는 75.0% 였습니다.
- 당시 방식 재현은 hampshire 예측 30건(10장, seed 3개) 중 2건만 맞혔으나(Recall 6.7%) 정확도는 55.0% 로 측정됐고, macro F1-score(클래스별 F1-score 의 평균)는 45.0% 였습니다.
- DINOv2 ViT-S/14 linear probe 의 hampshire Recall 은 60.0%, macro F1-score 는 70.7% 였습니다.
- DINOv3 의 정확도가 DINOv2 보다 21.3 포인트 낮게 측정된 원인이 timm 의 `global_pool` 기본값 차이인 것을 확인하고 수정했습니다 (53.7% 에서 74.7%).
- 학습 이미지를 정제한 효과는 확인하지 못했습니다.

---

## 재실험 학습 과정

### 재실험 데이터셋
- **동물 10종**: Open Images V7 에서 10종 중 1종만 있는 이미지를 클래스당 train 700장, val 150장 추출했습니다 (fox 는 train 560장, 합계 train 6,860장, val 1,500장).
- **돼지 품종 5종**: Wikimedia Commons, Open Images V7, YFCC15M(Flickr 의 공개 라이선스 사진 목록)에서 품종 이름으로 찾은 728장을 다운로드했고, 정제 후 100장이 남았습니다.

![berkshire](./classifier/breeds/berkshire.jpg)
![duroc](./classifier/breeds/duroc.jpg)
![hampshire](./classifier/breeds/hampshire.jpg)
![landrace](./classifier/breeds/landrace.jpg)
![yorkshire](./classifier/breeds/yorkshire.jpg)
*정제 후 남은 이미지의 예. 윗줄 왼쪽부터 berkshire, duroc, hampshire, 아랫줄은 landrace, yorkshire 입니다. hampshire 사진은 Evelyn Simak (CC BY-SA 2.0), yorkshire 사진은 Jean (CC BY 2.0)의 사진을 4:3 으로 자른 이미지입니다.*

### 데이터 정제

```chart
kind: segments
title: 다운로드한 품종 이미지 728장의 처리 결과
unit: 장
parts:
  - { label: "학습과 평가에 사용", value: 100 }
  - { label: "수동 확인에서 제외", value: 163 }
  - { label: "zero-shot 선별에서 제외", value: 433 }
  - { label: "중복", value: 32 }
```

1. **중복 제거**: perceptual hash(이미지를 64 bit 로 요약한 값)의 차이가 6 bit 이하이거나 DINOv2 특징 벡터의 코사인 유사도가 0.95 이상인 이미지를 중복으로 처리해 32장을 제거했습니다.
2. **zero-shot 선별**: 학습 없이 이미지와 문장의 유사도로 분류하는 SigLIP 2 로 유지 문장 4개("a photo of a live pig" 등)와 제외 문장 11개("an old engraving or a scanned book page" 등)의 확률을 구해, 유지 문장의 확률 합이 0.5 미만인 433장을 제외했습니다 (확률이 가장 높은 제외 문장 기준으로 돼지가 없는 사진 213장, 고기와 음식 89장, 그림 68장, 글자와 로고 59장, 그 외 4장).
3. **수동 확인**: 남은 263장과 제외된 433장을 번호를 붙인 격자 이미지 20장으로 만들어 수동으로 확인했습니다. 263장 중 163장을 추가로 제외했고, 제외된 433장 중 다시 포함한 이미지는 없었습니다.

| 수동 확인에서 제외한 사유 | 장수 |
|---|---|
| 흑백 사진 | 58 |
| 그림, 판화, 옛 인쇄물 | 35 |
| 돼지의 털색과 무늬가 레이블의 품종과 다름 | 26 |
| 돼지가 멀거나 몸 전체가 보이지 않아 품종 판별 불가 | 18 |
| 책 페이지, 신문, 간판 | 17 |
| 서로 다른 품종이 함께 촬영됨 | 4 |
| 고기 2장, 돼지가 없는 사진 2장, 다른 동물 1장 | 5 |

5종은 털색으로 구분하는 품종이어서(berkshire 는 검은 털에 흰 발, duroc 은 적갈색, hampshire 는 검은 털에 어깨의 흰 띠, landrace 와 yorkshire 는 흰색), 색을 알 수 없는 흑백 사진은 품종과 관계없이 전부 제외했습니다.

| 품종 | 다운로드 | 중복 제거 후 | 정제 후 |
|---|---|---|---|
| berkshire | 216 | 205 | 30 |
| duroc | 101 | 97 | 30 |
| hampshire | 115 | 110 | 10 |
| landrace | 27 | 24 | 12 |
| yorkshire | 269 | 260 | 18 |
| 합계 | 728 | 696 | 100 |

### 품종 이름 검색 결과의 노이즈
**문제점**:
- Wikimedia Commons 검색으로 다운로드한 397장 중 정제 후 6장만 남았습니다.
- Berkshire, Hampshire, Yorkshire 는 영국의 지역 이름이고 boar(수퇘지)와 sow(암퇘지)도 지명에 쓰이기 때문에, 검색어 `Hampshire boar` 는 미국 New Hampshire 주 Hampton Beach 의 "Great Boar's Head" 엽서를, `Yorkshire sow` 는 영국 Yorkshire 지역의 거리 "Sow Hill" 의 1912년 사진을 반환했습니다.
- 제외한 이미지는 당시의 데이터셋 구축에서 문제가 된 노이즈(관련 없는 이미지, 일러스트 등)와 같은 종류였습니다.

![hampshire 로 수집된 해변 엽서](./classifier/noise/hampshire-postcard.jpg)
![yorkshire 로 수집된 1912년 거리 사진](./classifier/noise/yorkshire-street.jpg)
![yorkshire 로 수집된 찻잔과 받침](./classifier/noise/yorkshire-teacup.jpg)
![berkshire 로 수집된 1883년 판화](./classifier/noise/berkshire-print.jpg)
![yorkshire 로 수집된 흑백 사진](./classifier/noise/yorkshire-mono.jpg)
![yorkshire 로 수집된 책 페이지](./classifier/noise/yorkshire-page.jpg)
*제외한 이미지 6장. 윗줄은 품종 이름 검색으로 수집된 해변 엽서, 1912년 거리 사진, 찻잔이고 아랫줄은 판화, 흑백 사진, 책 페이지입니다.*

**개선 방안**:
- 사람이 분류한 Wikimedia Commons 의 품종 카테고리를 검색 결과보다 우선 사용했습니다 (카테고리로 수집한 174장 중 73장이 남음).
- 지명만 겹친 결과는 관련도 순서의 뒤쪽에 있었으므로, 검색어 1개당 관련도 상위 50건만 후보로 사용했습니다.

| 수집 방법 | 다운로드 | 정제 후 | 남은 비율 |
|---|---|---|---|
| Wikimedia Commons 검색 | 397 | 6 | 1.5% |
| Wikimedia Commons 품종 카테고리 | 174 | 73 | 42.0% |
| YFCC15M | 118 | 15 | 12.7% |
| Open Images V7 제목 검색 | 39 | 6 | 15.4% |

### 평가 지표
- **정확도**: 전체 이미지 중 맞힌 비율. 30장인 품종의 결과가 10장인 품종의 3배로 반영되어, 클래스 불균형에서는 장수가 적은 클래스의 오류가 드러나지 않음
- **클래스별 Precision, Recall**: 품종마다 따로 계산해 장수가 적은 클래스의 결과를 확인
- **macro F1-score**: 클래스별 F1-score 의 평균. 클래스의 장수와 관계없이 같은 비중으로 반영됨
- **Confusion Matrix**: 어떤 품종을 어떤 품종으로 잘못 예측했는지 확인

### 평가 방식
**문제점**:
- 같은 저작자가 촬영한 비슷한 사진이 여러 장 있어, 해당 사진들이 train 과 val 에 나뉘어 들어가면 품종 대신 배경을 구분해도 검증 정확도가 높게 측정될 수 있었습니다.
- 비슷한 이미지를 같은 fold 에 넣기 위해 코사인 유사도 0.80 이상인 이미지를 품종 구분 없이 군집 1개로 묶으니, 비슷한 돼지 사진이 연쇄적으로 이어져 100장 중 98장이 군집 1개가 되어 fold 를 나눌 수 없었습니다.

**개선 방안**:
- 같은 품종 안에서 저작자가 같거나 DINOv2 특징 벡터의 코사인 유사도가 0.92 이상인 이미지만 군집 1개로 묶도록 규칙을 수정했습니다 (100장이 군집 57개: berkshire 16, duroc 15, hampshire 6, landrace 8, yorkshire 12).
- 같은 군집의 이미지는 전부 같은 fold 에 들어가도록 군집 단위로 fold 를 나눴습니다.
- 품종 비율을 유지하는 5-fold 교차 검증을 seed 3개로 반복했습니다. seed 마다 5 fold 의 예측을 합쳐 100장 전체에 대한 지표 1개를 계산하고, seed 3개의 평균과 표준편차를 구했습니다.
- 동물 10종은 고정된 val 1,500장으로 평가하고 seed 3개의 평균을 구했습니다.

### 비교한 모델
| 방법 | 학습하는 부분 | 특징 벡터 크기 |
|---|---|---|
| EfficientNet-B0 파인튜닝 (당시 방식 재현) | 백본 전체와 분류기 2개 | 1,280 |
| DINOv2 ViT-S/14 linear probe | 선형 분류층 | 384 |
| DINOv3 ViT-S/16 linear probe | 선형 분류층 | 384 |
| DINOv2 ViT-B/14 linear probe | 선형 분류층 | 768 |
| SigLIP 2 B/16 linear probe | 선형 분류층 | 768 |
| SigLIP 2 B/16 zero-shot | 없음 | 768 |

- **DINOv2, DINOv3**: 레이블 없이 이미지만으로 사전 학습된 ViT(Vision Transformer) 백본입니다.
- **SigLIP 2**: 이미지와 문장의 쌍으로 사전 학습된 모델이어서, 학습 없이 "this is a photo of a duroc pig." 같은 클래스 이름 문장과 이미지의 유사도로 분류하는 zero-shot 도 측정했습니다.

### 재실험 학습 파라미터 설정
- **linear probe**: 모든 백본에 같은 값(AdamW, 학습률 0.001, weight decay 0.01, cosine 스케줄러)을 사용했고, 검증 fold 의 결과를 보고 값을 고르지 않았습니다. 동물은 30 에폭에 배치 크기 256, 품종은 100 에폭에 배치 크기 64 이며, 특징 벡터는 train 의 평균과 표준편차로 표준화했습니다.
- **당시 방식 재현**: 전처리, 증강, 학습 파라미터는 당시 값을 그대로 사용해 EfficientNet-B0 백본 전체와 분류기 2개를 학습했습니다 (배치 크기 64, Adam, 학습률 0.001, 15 에폭). 학습률 스케줄러는 당시 기록(15 에폭에 0.00035)에 맞춰 동물과 품종의 val loss 합이 2 에폭 동안 감소하지 않으면 학습률을 0.7배로 낮추도록 했고, 지표는 15번째 에폭의 값입니다.

---

## 재실험 성능 및 결과

### 방법별 성능 비교

```chart
kind: bars
title: 돼지 품종 5종 정확도
note: 같은 100장을 같은 fold 로 나눠 측정한 값. seed 3개의 평균 (zero-shot 은 1회 측정)
max: 100
unit: "%"
digits: 1
rows:
  - { label: "DINOv2 ViT-S/14", sub: "linear probe", value: 75.0 }
  - { label: "DINOv3 ViT-S/16", sub: "linear probe", value: 74.7 }
  - { label: "SigLIP 2 B/16", sub: "zero-shot", value: 70.0 }
  - { label: "DINOv2 ViT-B/14", sub: "linear probe", value: 69.0 }
  - { label: "SigLIP 2 B/16", sub: "linear probe", value: 61.7 }
  - { label: "EfficientNet-B0", sub: "당시 방식 재현", value: 55.0 }
```

| 방법 | 품종 정확도 | 품종 macro F1-score | 동물 10종 정확도 |
|---|---|---|---|
| DINOv2 ViT-S/14 linear probe | 75.0 ± 3.6% | 70.7 ± 4.2% | 93.7 ± 0.1% |
| DINOv3 ViT-S/16 linear probe | 74.7 ± 2.1% | 70.2 ± 2.5% | 93.4 ± 0.1% |
| SigLIP 2 B/16 zero-shot | 70.0% | 61.0% | 97.3% |
| DINOv2 ViT-B/14 linear probe | 69.0 ± 4.6% | 62.1 ± 4.1% | 95.6 ± 0.1% |
| SigLIP 2 B/16 linear probe | 61.7 ± 2.5% | 55.9 ± 3.7% | 97.3 ± 0.1% |
| EfficientNet-B0 파인튜닝 (당시 방식 재현) | 55.0 ± 3.0% | 45.0 ± 3.8% | 79.0 ± 1.5% |

± 는 seed 3개의 표준편차이고, zero-shot 은 학습이 없어 1회 측정한 값입니다.

- **당시 방식 재현과 linear probe**: 같은 100장에서 당시 방식 재현의 품종 정확도는 55.0%, 백본을 고정하고 선형 분류층만 학습한 DINOv2 ViT-S/14 는 75.0% 였습니다 (fold 15개 중 12개에서 DINOv2 ViT-S/14 가 높고, 2개는 같고, 1개는 낮음).
- **과적합**: 당시 방식 재현에서 품종 train loss 는 1 에폭 1.52 에서 15 에폭 0.06 으로 감소했으나, 품종 val loss 는 1 에폭 1.90, 15 에폭 2.05 로 감소하지 않았습니다. 당시의 학습 기록(품종 train loss 1.235 에서 0.145, 품종 val loss 1.093 에서 1.562)과 같은 양상의 과적합이었습니다.
- **백본 크기**: 동물 10종에서는 백본이 큰 DINOv2 ViT-B/14(95.6%)가 ViT-S/14(93.7%)보다 높았으나, 품종에서는 ViT-S/14(75.0%)가 ViT-B/14(69.0%)보다 높았습니다 (fold 15개 중 11개에서 ViT-S/14 가 높음).
- **DINOv2 와 DINOv3**: DINOv2 ViT-S/14 와 DINOv3 ViT-S/16 의 품종 정확도는 75.0% 와 74.7% 이고 fold 15개 중 5개는 DINOv2 가, 5개는 DINOv3 가 높아, 100장으로는 두 모델의 차이를 구분하지 못했습니다.

### 클래스별 결과

```chart
kind: matrix
title: EfficientNet-B0 파인튜닝 (당시 방식 재현)의 품종 Confusion Matrix
note: seed 3개의 예측을 합한 300건
labels: ["berkshire", "duroc", "hampshire", "landrace", "yorkshire"]
rows: [[63, 7, 17, 0, 3], [14, 67, 3, 1, 5], [26, 2, 2, 0, 0], [0, 2, 2, 13, 19], [4, 16, 2, 12, 20]]
```

- 당시 방식 재현은 hampshire 30건 중 26건을 berkshire 로 예측해, hampshire 의 Recall 은 6.7% 였습니다.
- hampshire 는 100장 중 10장이어서, hampshire 를 거의 맞히지 못해도 정확도는 55.0% 로 측정됐고 macro F1-score 는 45.0% 였습니다. 사수가 지적한 Class간 불균형 상황이며, 정확도만 측정했다면 확인할 수 없는 결과였습니다.

```chart
kind: matrix
title: DINOv2 ViT-S/14 linear probe 의 품종 Confusion Matrix
note: seed 3개의 예측을 합한 300건
labels: ["berkshire", "duroc", "hampshire", "landrace", "yorkshire"]
rows: [[68, 2, 16, 0, 4], [6, 75, 0, 1, 8], [11, 0, 18, 0, 1], [0, 0, 0, 21, 15], [0, 0, 0, 11, 43]]
```

- DINOv2 ViT-S/14 linear probe 에서는 hampshire 의 Recall 이 6.7% 에서 60.0% 로 올랐습니다.
- 잘못 예측한 75건 중 53건은 털색이 같은 품종 사이의 오류였습니다 (검은색인 berkshire 와 hampshire 사이 27건, 흰색인 landrace 와 yorkshire 사이 26건).
- 장수가 적은 hampshire(10장)와 landrace(12장)의 Recall 이 60.0%, 58.3% 로 낮아, macro F1-score(70.7%)가 정확도(75.0%)보다 낮았습니다.

### 학습 이미지 수별 정확도

```chart
kind: line
title: 학습 이미지 수와 품종 정확도
note: 품종마다 최대 5, 10, 20장을 뽑은 경우와 전부 쓴 경우. seed 1개의 5 fold 를 고정하고 표본 추출을 10회 반복한 평균
x: ["25장", "48장", "72장", "80장"]
xLabel: 학습에 쓴 이미지 수(fold 평균)
series:
  - { name: "DINOv2 ViT-S/14", values: [66.2, 73.3, 74.9, 75.4] }
  - { name: "DINOv3 ViT-S/16", values: [60.2, 72.9, 75.3, 74.5] }
  - { name: "SigLIP 2 B/16", values: [43.2, 54.3, 59.0, 59.9] }
refs:
  - { value: 70.0, label: "SigLIP 2 zero-shot 70.0%" }
yMin: 40
yMax: 80
unit: "%"
digits: 1
```

- fold 마다 학습에 쓸 수 있는 이미지는 hampshire 6 ~ 9장, landrace 9 ~ 10장이어서, 품종당 10장 조건부터는 두 품종의 이미지를 전부 사용했습니다.
- DINOv2 ViT-S/14 는 평균 25장(품종당 최대 5장)에서 66.2%, 평균 48장(품종당 최대 10장)에서 73.3%, 80장 전부에서 75.4% 였고, 48장에서 80장으로 늘린 구간의 차이는 2.1 포인트였습니다.
- SigLIP 2 는 80장으로 학습한 linear probe(59.9%)가 학습 없는 zero-shot(70.0%)보다 낮았습니다.

### zero-shot 분류의 yorkshire Recall 16.7%
**문제점**:
- SigLIP 2 zero-shot 의 정확도는 70.0% 로 linear probe 4종 중 2종(DINOv2 ViT-B/14 69.0%, SigLIP 2 61.7%)보다 높았으나, Recall 은 yorkshire 16.7%(18장 중 3장), hampshire 40.0% 였습니다 (나머지 3종은 80.0% 이상).
- 흰색 품종 30장(landrace 12장, yorkshire 18장) 중 25장을 landrace 로 예측했습니다.

**개선 방안**:
- 클래스 이름 문장에 품종의 외형 설명을 추가했습니다 (yorkshire 의 문장: "this is a photo of a yorkshire pig, a large white pig with erect ears.").

| 문장 | 정확도 | macro F1-score | berkshire | duroc | hampshire | landrace | yorkshire |
|---|---|---|---|---|---|---|---|
| 품종 이름만 | 70.0% | 61.0% | 80.0% | 93.3% | 40.0% | 91.7% | 16.7% |
| 품종 이름과 외형 설명 | 68.0% | 63.0% | 50.0% | 96.7% | 80.0% | 83.3% | 33.3% |

품종별 값은 Recall 입니다.

- yorkshire 의 Recall 은 16.7% 에서 33.3% 로, hampshire 는 40.0% 에서 80.0% 로 올랐으나, berkshire 는 80.0% 에서 50.0% 로 내려갔습니다.
- 정확도는 품종 이름만 쓴 문장이 높고(70.0%, 68.0%) macro F1-score 는 외형 설명을 추가한 문장이 높아(61.0%, 63.0%), 정확도로 고른 문장과 macro F1-score 로 고른 문장이 달랐습니다.

### DINOv3 의 정확도가 DINOv2 보다 21.3 포인트 낮음
**문제점**:
- 첫 측정에서 DINOv3 ViT-S/16 의 품종 정확도는 53.7% 로, 크기가 같은 DINOv2 ViT-S/14(75.0%)보다 21.3 포인트 낮았습니다. 동물 10종도 88.9% 와 93.7% 로 DINOv3 가 낮았습니다.
- 두 모델을 timm 의 같은 함수 `timm.create_model(name, num_classes=0)` 로 로드해 특징 벡터를 추출했는데, timm 1.0.32 에서 `global_pool` 의 기본값이 DINOv2 모델은 `token`(CLS 토큰의 출력), DINOv3 모델은 `avg`(패치 토큰 출력의 평균)였습니다. 코드는 같았지만 두 모델에서 종류가 다른 특징 벡터를 추출해 비교했기 때문인 것으로 확인되었습니다.

**개선 방안**:
- `global_pool` 을 모델마다 명시하고, DINOv3 를 `token` 으로 다시 추출했습니다.
- 품종 정확도는 53.7% 에서 74.7% 로, 동물 정확도는 88.9% 에서 93.4% 로 올랐습니다 (fold 15개 중 13개에서 `token` 이 높고 2개는 같음).

### 학습 이미지 정제 효과 미확인
노이즈를 제외한 이미지로 학습하면 품종 정확도가 오를 것으로 예상하고, 검증 fold 는 정제한 100장으로 고정한 채 학습 집합만 변경해 비교했습니다 (정제 후 학습 집합은 fold 마다 79 ~ 81장, 정제 전 학습 집합은 중복만 제거한 696장에서 검증 fold 와 같은 군집의 이미지를 제외한 665 ~ 676장).

| 방법 | 정제 후 이미지로 학습 | 정제 전 이미지로 학습 | 차이 |
|---|---|---|---|
| DINOv2 ViT-S/14 linear probe | 75.0% | 77.1% | -2.1 ± 7.2 |
| DINOv3 ViT-S/16 linear probe | 74.7% | 71.7% | +3.0 ± 14.2 |
| DINOv2 ViT-B/14 linear probe | 68.9% | 68.0% | +0.9 ± 10.4 |
| SigLIP 2 B/16 linear probe | 61.8% | 57.0% | +4.8 ± 11.9 |
| EfficientNet-B0 파인튜닝 (당시 방식 재현) | 55.0% | 59.4% | -4.4 ± 13.4 |

정확도는 fold 15개의 평균이고, 차이는 fold 마다 계산한 값의 평균 ± 표준편차(포인트)입니다.

- 5개 방법 모두 차이의 평균(-4.4 ~ +4.8 포인트)이 fold 사이의 표준편차(7.2 ~ 14.2 포인트)보다 작아, 학습 집합을 정제한 효과를 확인하지 못했습니다.
- 검증 fold 1개는 19 ~ 21장이어서 이미지 1장이 약 5 포인트에 해당하므로, 5 포인트보다 작은 차이는 구분할 수 없었습니다.
- 다만 정제 전 696장에는 돼지가 없는 이미지가 섞여 있어 검증에 사용할 수 없으므로, 정제는 검증 집합을 구성하는 데 필요했습니다.

---

## 재실험 회고

### 재실험에서 배운 점
- **평가 지표**: 정확도 55.0% 인 모델이 hampshire 를 30건 중 2건만 맞히는 것을 확인하면서, 클래스 불균형이 있을 때는 정확도와 함께 클래스별 Recall 과 macro F1-score 를 확인해야 한다는 것을 배웠습니다. zero-shot 의 문장도 정확도로 고른 결과와 macro F1-score 로 고른 결과가 달랐습니다.
- **특징 추출 설정**: 같은 함수로 로드한 모델도 `global_pool` 기본값에 따라 종류가 다른 특징 벡터가 추출되는 것을 확인했고, 모델을 비교할 때는 추출 설정을 모델마다 명시해야 한다는 것을 배웠습니다.
- **검증 집합 크기**: 검증 fold 1개가 19 ~ 21장이면 이미지 1장이 약 5 포인트에 해당해, 5 포인트보다 작은 차이는 구분할 수 없다는 것을 확인했습니다.
- **데이터 수집**: 품종 이름이 지명과 겹쳐 검색으로 다운로드한 이미지의 대부분이 노이즈였고(397장 중 6장만 유효), 사람이 분류한 카테고리가 검색보다 유효 데이터의 비율이 높다는 것을 확인했습니다 (42.0%, 1.5%).

### 재실험의 한계
- **데이터 수**: 품종 이미지는 100장이고 hampshire 10장, landrace 12장이어서, fold 15개의 정확도 표준편차가 방법에 따라 12.8 ~ 14.4 포인트였습니다.
- **당시 수치와의 비교**: 당시의 정확도(동물 85.9%, 품종 58.7%)는 검색 썸네일로, 재현값(동물 79.0%, 품종 55.0%)은 2026년 12월에 수집한 공개 이미지로 측정한 값이어서 데이터가 다릅니다.
- **품종 레이블**: 사진의 품종은 Wikimedia Commons 의 카테고리, 사진 제목, 수동으로 확인한 외형으로 정했으며, 혈통 기록으로 확인한 품종은 아닙니다.
- **측정 범위**: DINOv2, DINOv3, SigLIP 2 는 백본을 고정한 linear probe 만 측정했고 파인튜닝한 결과는 측정하지 않았습니다. EfficientNet-B0 는 파인튜닝만 측정했기 때문에, 55.0% 와 75.0% 의 차이가 백본 때문인지 학습 방식 때문인지는 구분하지 못했습니다.
